import sys
import os
import ctypes

# Force load the problem DLL manually to bypass Windows lookup bugs
try:
    ctypes.CDLL(r"D:\projects\RetailSense AI\backend\venv\Lib\site-packages\torch\lib\fbgemm.dll")
except Exception:
    pass

from ultralytics import YOLO
# ... rest of your code ...
# Prevent Intel OpenMP / c10.dll conflicts on Windows
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

# Force Python to look at the parent directory (backend/app)
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Your existing imports continue below...
import cv2
import numpy as np
from ultralytics import YOLO
from insightface.app import FaceAnalysis
from database.visitor_repo import save_visit

# ==========================================
# LOAD MODELS
# ==========================================

print("Loading YOLO...")
yolo = YOLO("yolov8n.pt")

print("Loading InsightFace...")
face_app = FaceAnalysis(
    name="buffalo_s",
    providers=["CPUExecutionProvider"]
)

face_app.prepare(
    ctx_id=0,
    det_size=(640, 640)
)

# ==========================================
# AGE BUCKETS
# ==========================================

def age_bucket(age):

    if age <= 25:
        return "18-25"

    elif age <= 35:
        return "26-35"

    elif age <= 50:
        return "36-50"

    else:
        return "50+"

# ==========================================
# SOURCE
# ==========================================

SOURCE = "sample1.mp4"

# SOURCE = 0   # Webcam

cap = cv2.VideoCapture(SOURCE)

if not cap.isOpened():
    print("❌ ERROR: Source not opened")
    exit()

print("✅ Source opened successfully")

# ==========================================
# STORAGE
# ==========================================

customer_data = {}

# track_id -> demographics

# ==========================================
# MAIN LOOP
# ==========================================

while True:

    ret, frame = cap.read()

    if not ret:
        print("✅ Video finished")
        break

    results = yolo.track(
        frame,
        conf=0.3,
        classes=[0],
        persist=True,
        tracker="bytetrack.yaml",
        verbose=False
    )

    if results[0].boxes.id is None:

        cv2.imshow(
            "Retail Analytics",
            frame
        )

        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

        continue

    boxes = results[0].boxes.xyxy.cpu().numpy()
    ids = results[0].boxes.id.cpu().numpy()
    confs = results[0].boxes.conf.cpu().numpy()

    for box, track_id, conf in zip(
        boxes,
        ids,
        confs
    ):

        if conf < 0.45:
            continue

        track_id = int(track_id)

        x1, y1, x2, y2 = map(
            int,
            box
        )

        person_crop = frame[
            y1:y2,
            x1:x2
        ]

        # ======================================
        # ANALYZE ONLY NEW CUSTOMERS
        # ======================================

        if track_id not in customer_data:

            try:

                faces = face_app.get(
                    person_crop
                )

                if faces:

                    face = max(
                        faces,
                        key=lambda f: f.det_score
                    )

                    fw = (
                        face.bbox[2]
                        - face.bbox[0]
                    )

                    if (
                        face.det_score > 0.70
                        and fw > 40
                    ):

                        gender = (
                            "Male"
                            if face.gender == 1
                            else "Female"
                        )

                        age_group = age_bucket(
                            int(face.age)
                        )

                        customer_data[
                            track_id
                        ] = {
                            "gender": gender,
                            "age_group": age_group
                        }

                        print(
                            f"Customer {track_id}: "
                            f"{gender}, "
                            f"{age_group}"
                        )
                        save_visit(track_id,gender,age_group)

            except Exception as e:

                print(
                    "Face Error:",
                    e
                )
        
        # ======================================
        # LABELS
        # ======================================

        if track_id in customer_data:

            gender = customer_data[
                track_id
            ]["gender"]

            age_group = customer_data[
                track_id
            ]["age_group"]

            label = (
                f"{gender} | "
                f"{age_group}"
            )

            color = (0, 255, 0)

        else:

            label = (
                f"Customer {track_id}"
            )

            color = (0, 165, 255)

        # ======================================
        # DRAW
        # ======================================

        cv2.rectangle(
            frame,
            (x1, y1),
            (x2, y2),
            color,
            2
        )

        cv2.putText(
            frame,
            label,
            (x1, y1 - 10),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            color,
            2
        )

    # ======================================
    # DASHBOARD COUNTS
    # ======================================

    males = sum(
        1
        for c in customer_data.values()
        if c["gender"] == "Male"
    )

    females = sum(
        1
        for c in customer_data.values()
        if c["gender"] == "Female"
    )

    age_18_25 = sum(
        1
        for c in customer_data.values()
        if c["age_group"] == "18-25"
    )

    age_26_35 = sum(
        1
        for c in customer_data.values()
        if c["age_group"] == "26-35"
    )

    age_36_50 = sum(
        1
        for c in customer_data.values()
        if c["age_group"] == "36-50"
    )

    age_50_plus = sum(
        1
        for c in customer_data.values()
        if c["age_group"] == "50+"
    )

    cv2.putText(
        frame,
        f"Male: {males}",
        (20, 30),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (255, 0, 0),
        2
    )

    cv2.putText(
        frame,
        f"Female: {females}",
        (20, 60),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (255, 0, 255),
        2
    )

    cv2.putText(
        frame,
        f"Total: {len(customer_data)}",
        (20, 90),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (0, 255, 255),
        2
    )

    # Resize to a smaller layout (e.g., 854x480 or 640x360)
    small_frame = cv2.resize(frame, (854, 480)) 
    cv2.imshow("Retail Analytics", small_frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# ==========================================
# SUMMARY
# ==========================================

print("\n===== SESSION SUMMARY =====")

print("Total Customers:",
      len(customer_data))

print("Male:",
      males)

print("Female:",
      females)

print("18-25:",
      age_18_25)

print("26-35:",
      age_26_35)

print("36-50:",
      age_36_50)

print("50+:",
      age_50_plus)

cap.release()
cv2.destroyAllWindows()