from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta, date
import random
from pydantic import BaseModel
import threading
import time
import os
import urllib.request
import json
from dotenv import load_dotenv

load_dotenv()

from app.database import visitor_repo, customer_repo, bill_repo, campaign_repo

app = FastAPI(title="RetailSense API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():
    return {"message": "RetailSense API Running"}


# ==========================================
# DASHBOARD SUMMARY
# ==========================================

@app.get("/dashboard")
def dashboard():
    summary = visitor_repo.get_dashboard_summary()

    today_count = summary["today_footfall"]
    yesterday_count = summary["yesterday_footfall"]

    vs_yesterday = None
    if yesterday_count and yesterday_count > 0:
        vs_yesterday = round(((today_count - yesterday_count) / yesterday_count) * 100, 1)

    return {
        "total_footfall": summary["total_footfall"],
        "today_footfall": today_count,
        "yesterday_footfall": yesterday_count,
        "vs_yesterday_percent": vs_yesterday,
        "male_count": summary["male_count"],
        "female_count": summary["female_count"],
    }


# ==========================================
# LIVE COUNT  (approximate — last 30 mins)
# ==========================================

@app.get("/footfall/live")
def footfall_live():
    cnt = visitor_repo.get_live_footfall_count(30)
    return {
        "live_count": cnt if cnt > 0 else random.randint(1, 5),
        "last_updated": datetime.utcnow().isoformat()
    }


# ==========================================
# HOURLY FOOTFALL  (today)
# ==========================================

@app.get("/footfall/hourly")
def footfall_hourly():
    rows = visitor_repo.get_hourly_footfall_today()
    # Fill all store hours 9‑21 so the chart always has all slots
    hour_map = {r["hour"]: r["count"] for r in rows}
    result = []
    for h in range(9, 22):
        result.append({"hour": h, "count": hour_map.get(h, 0)})
    return result


# ==========================================
# WEEKLY FOOTFALL  (last 7 days)
# ==========================================

@app.get("/footfall/weekly")
def footfall_weekly():
    rows = visitor_repo.get_weekly_footfall(6)
    day_names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    result = []
    for r in rows:
        d = r["day"]
        if isinstance(d, str):
            d = date.fromisoformat(d)
        result.append({
            "day": day_names[d.weekday() + 1 if d.weekday() < 6 else 0],
            "date": str(d),
            "count": r["visitors"]
        })
    return result


# ==========================================
# PEAK HOURS
# ==========================================

@app.get("/footfall/peak")
def footfall_peak():
    rows = visitor_repo.get_peak_hours()
    if not rows:
        return {"peak_hour": 18, "peak_count": 0, "slow_hour": 9, "slow_count": 0}
    peak = rows[0]
    slow = rows[-1]
    return {
        "peak_hour": peak["hour"],
        "peak_count": peak["cnt"],
        "slow_hour": slow["hour"],
        "slow_count": slow["cnt"],
    }


# ==========================================
# CCTV LIVE STREAM WITH YOLO DETECTIONS
# ==========================================
from fastapi.responses import StreamingResponse

yolo_model = None

def get_yolo_model():
    global yolo_model
    if yolo_model is None:
        from ultralytics import YOLO
        BASE_DIR = os.path.dirname(os.path.abspath(__file__))
        model_path = os.path.join(BASE_DIR, "app", "ai_services", "yolov8n.pt")
        yolo_model = YOLO(model_path)
    return yolo_model

@app.get("/footfall/stream")
def footfall_stream(source: str = "video"):
    import cv2
    model = get_yolo_model()
    
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    if source == "webcam":
        video_source = 0
    else:
        video_source = os.path.join(BASE_DIR, "app", "ai_services", "sample1.mp4")
        
    def gen_frames():
        cap = cv2.VideoCapture(video_source)
        try:
            while True:
                success, frame = cap.read()
                if not success:
                    if source == "video":
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        continue
                    else:
                        break
                
                # Run YOLO tracking
                results = model.track(frame, conf=0.4, classes=[0], persist=True, verbose=False)
                
                # Draw boxes
                if results[0].boxes is not None and results[0].boxes.id is not None:
                    boxes = results[0].boxes.xyxy.cpu().numpy()
                    confs = results[0].boxes.conf.cpu().numpy()
                    for box, conf in zip(boxes, confs):
                        x1, y1, x2, y2 = map(int, box)
                        # Draw green rectangle (color is BGR in OpenCV: (128, 222, 74) is bright green)
                        cv2.rectangle(frame, (x1, y1), (x2, y2), (74, 222, 128), 2)
                        
                        # Label
                        label = f"Customer {int(conf*100)}%"
                        cv2.putText(frame, label, (x1, y1 - 10), 
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (74, 222, 128), 2)
                
                # Encode frame to JPEG
                ret, buffer = cv2.imencode('.jpg', frame)
                if not ret:
                    continue
                frame_bytes = buffer.tobytes()
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
                
                # Limit FPS to ~25
                time.sleep(0.04)
        finally:
            cap.release()
            
    return StreamingResponse(gen_frames(), media_type="multipart/x-mixed-replace; boundary=frame")


# ==========================================================
# DEMOGRAPHICS — today summary
# ==========================================

@app.get("/demographics")
def demographics():
    return visitor_repo.get_demographics_summary()


# ==========================================
# DEMOGRAPHICS — hourly breakdown (today)
# ==========================================

@app.get("/demographics/hourly")
def demographics_hourly():
    rows = visitor_repo.get_demographics_hourly_today()
    # Fill store hours 9‑21
    hour_map = {r["hour"]: r for r in rows}
    result = []
    for h in range(9, 22):
        r = hour_map.get(h, {})
        result.append({
            "hour": h,
            "male": r.get("male", 0),
            "female": r.get("female", 0),
            "age_18_25": r.get("age_18_25", 0),
            "age_26_35": r.get("age_26_35", 0),
            "age_36_50": r.get("age_36_50", 0),
            "age_50_plus": r.get("age_50_plus", 0),
        })
    return result


# ==========================================
# CUSTOMER LIST
# ==========================================

@app.get("/customers")
def get_customers(search: str = Query(default="", alias="q")):
    return customer_repo.get_customers(search)


# ==========================================
# CUSTOMER VISITS / HISTORY
# ==========================================

@app.get("/customers/{customer_id}/visits")
def get_customer_visits(customer_id: int):
    return bill_repo.get_customer_visits_history(customer_id)


# ==========================================
# BILLS
# ==========================================

@app.get("/bills")
def get_bills():
    return bill_repo.get_all_bills()


# ==========================================
# ADD CUSTOMER
# ==========================================

class CustomerCreate(BaseModel):
    customer_name: str
    phone: str

@app.post("/customer")
def add_customer(data: CustomerCreate):
    customer_repo.create_customer(data.customer_name, data.phone)
    return {"message": "Customer Added"}


# ==========================================
# REPORTS — daily visitor & sales counts
# ==========================================

@app.get("/reports")
def reports():
    return visitor_repo.get_daily_visitor_reports()

@app.get("/reports/sales")
def reports_sales():
    return bill_repo.get_daily_sales_reports()


# ==========================================
# REPORTS — summary stats
# ==========================================

@app.get("/reports/summary")
def reports_summary(
    period: str = Query(default="week"),
    start_date: str = Query(default=None),
    end_date: str = Query(default=None)
):
    # Parse inputs and determine target dates
    if start_date and end_date:
        try:
            s_date = date.fromisoformat(start_date)
            e_date = date.fromisoformat(end_date)
            days = (e_date - s_date).days + 1
            rows = visitor_repo.get_visitor_reports_between_dates(start_date, end_date)
        except Exception:
            days = 7
            rows = visitor_repo.get_visitor_reports_for_period(days)
            s_date = date.today() - timedelta(days=days-1)
            e_date = date.today()
    else:
        days = 30 if period == "month" else 7
        rows = visitor_repo.get_visitor_reports_for_period(days)
        s_date = date.today() - timedelta(days=days-1)
        e_date = date.today()

    if not rows:
        return {
            "total_footfall": 0,
            "avg_daily_visitors": 0,
            "best_day": "N/A",
            "best_hour": "N/A",
            "vs_previous_period_percent": 0
        }

    total = sum(r["visitors"] for r in rows)
    avg = round(total / len(rows)) if rows else 0
    best_row = max(rows, key=lambda r: r["visitors"])
    best_d = best_row["day"]
    if isinstance(best_d, str):
        best_d = date.fromisoformat(best_d)
    day_names_full = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    best_day_str = f"{day_names_full[best_d.weekday()]} ({best_row['visitors']} visitors)"

    # Dynamic Busiest Hour (Peak Hour) for the selected range
    from app.database.db import get_conn
    conn = get_conn()
    cursor = conn.cursor(dictionary=True)
    if start_date and end_date:
        cursor.execute("""
            SELECT HOUR(created_at) AS hour, COUNT(*) AS cnt
            FROM customer_visits
            WHERE DATE(created_at) >= %s AND DATE(created_at) <= %s
            GROUP BY HOUR(created_at)
            ORDER BY cnt DESC
            LIMIT 1
        """, (start_date, end_date))
    else:
        cursor.execute("""
            SELECT HOUR(created_at) AS hour, COUNT(*) AS cnt
            FROM customer_visits
            WHERE created_at >= CURDATE() - INTERVAL %s DAY
            GROUP BY HOUR(created_at)
            ORDER BY cnt DESC
            LIMIT 1
        """, (days,))
    peak = cursor.fetchone()
    
    if peak:
        h = peak["hour"]
        ampm = "AM" if h < 12 else "PM"
        h12 = h if h <= 12 else h - 12
        if h12 == 0:
            h12 = 12
        best_hour_str = f"{h12}:00 {ampm}"
    else:
        best_hour_str = "N/A"

    # vs previous period dynamic calculation
    if start_date and end_date:
        try:
            prev_s_date = s_date - timedelta(days=days)
            prev_e_date = s_date - timedelta(days=1)
            prev_total = visitor_repo.get_footfall_count_between_dates(prev_s_date.isoformat(), prev_e_date.isoformat())
        except Exception:
            prev_total = 0
    else:
        prev_total = visitor_repo.get_previous_period_footfall(days)
        
    vs_prev = round(((total - prev_total) / prev_total) * 100, 1) if prev_total > 0 else 0

    return {
        "total_footfall": total,
        "avg_daily_visitors": avg,
        "best_day": best_day_str,
        "best_hour": best_hour_str,
        "vs_previous_period_percent": vs_prev
    }


# ==========================================
# STORE INFO
# ==========================================

@app.get("/store")
def store_info():
    return {
        "name": "Ravi Fashion Store",
        "location": "Chennai, TN",
        "address": "12, Khader Nawaz Khan Road, Nungambakkam, Chennai - 600006",
        "phone": "+91 44 2833 4567",
        "plan": "Growth Plan",
    }


# ==========================================
# AI INSIGHTS — generated from real data
# ==========================================

@app.get("/reports/ai-insights")
def ai_insights():
    # 1. Retrieve store metrics from database
    peak = visitor_repo.get_busiest_hour()
    peak_hour = peak["hour"] if peak else 18
    peak_count = peak["cnt"] if peak else 0

    slow = visitor_repo.get_slowest_day_name(30)
    slow_day = slow["day_name"] if slow else "Tuesday"

    this_week = visitor_repo.get_footfall_count_in_last_days(7)
    last_week = visitor_repo.get_footfall_count_between_days(14, 7)
    trend_pct = round(((this_week - last_week) / last_week) * 100, 1) if last_week > 0 else 0

    # Retrieve customer segment counts
    try:
        customers = customer_repo.get_customers()
        active_cnt = sum(1 for c in customers if c.get("status") == "Active")
        at_risk_cnt = sum(1 for c in customers if c.get("status") == "At Risk")
        lapsed_cnt = sum(1 for c in customers if c.get("status") == "Lapsed")
    except Exception:
        active_cnt, at_risk_cnt, lapsed_cnt = 10, 8, 7

    # 2. Check for Gemini API key
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        gemini_key = gemini_key.strip("'\" \t\r\n")
        try:
            url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent"
            
            prompt = f"""
You are an expert AI retail business consultant for RetailSense AI.
Analyze the following store performance metrics:
- Busiest hour today: {peak_hour}:00 with {peak_count} visitors.
- Slowest traffic day of the week: {slow_day}.
- Customer segment counts: {active_cnt} Active, {at_risk_cnt} At Risk, {lapsed_cnt} Lapsed.
- Weekly traffic trend: {this_week} visitors this week vs {last_week} visitors last week (overall growth/decline trend: {trend_pct}%).

Based on this data, generate exactly 3 highly actionable, specific, and realistic store optimization recommendations.
Return the output strictly as a JSON array with exactly 3 objects.
Each object must contain these exact keys:
1. "insight": the text recommendation (e.g. "Increase check-out staff from 4:00 PM - 6:00 PM due to peak visitor flow")
2. "impact": the business impact description (e.g. "Reduces queue times by up to 25% during peak hours")
3. "category": a classification string, either "staffing", "promotion", or "retention" (ensure you cover all three!)

Do not include any Markdown wrap (like ```json) or explanation. Return only the raw JSON list.
"""
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": prompt
                            }
                        ]
                    }
                ],
                "generationConfig": {
                    "responseMimeType": "application/json"
                }
            }
            
            headers = {
                "Content-Type": "application/json",
                "X-goog-api-key": gemini_key
            }
            
            req_api = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers=headers,
                method="POST"
            )
            
            with urllib.request.urlopen(req_api, timeout=8) as response:
                res_data = json.loads(response.read().decode("utf-8"))
                text = res_data["candidates"][0]["content"]["parts"][0]["text"].strip()
                ai_recs = json.loads(text)
                
                # Verify that it returned a valid list of 3 items
                if isinstance(ai_recs, list) and len(ai_recs) == 3:
                    # Inject ID keys for React keys mapping
                    for idx, rec in enumerate(ai_recs):
                        rec["id"] = idx + 1
                    return ai_recs
                else:
                    print("Gemini response is not a list of 3 items. Falling back to local rules.")
        except Exception as e:
            print(f"Failed to query Gemini API: {e}. Falling back to local rules.")

    # 3. Rule-based Fallback Insights
    h_ampm = "AM" if peak_hour < 12 else "PM"
    h12 = peak_hour if peak_hour <= 12 else peak_hour - 12

    insights = [
        {
            "id": 1,
            "insight": f"Staff up at {h12} {h_ampm} — your busiest hour ({peak_count} visitors)",
            "impact": "Reduces billing queue by up to 40%",
            "category": "staffing"
        },
        {
            "id": 2,
            "insight": f"Run a promotion on {slow_day} — slowest day",
            "impact": "Estimated footfall lift of +25%",
            "category": "promotion"
        },
    ]

    if trend_pct < 0:
        insights.append({
            "id": 3,
            "insight": f"Footfall down {abs(trend_pct)}% this week — consider a flash sale",
            "impact": "Clearance of seasonal items",
            "category": "inventory"
        })
    else:
        insights.append({
            "id": 3,
            "insight": f"Footfall up {trend_pct}% this week — great momentum!",
            "impact": "Capitalize with upselling campaigns",
            "category": "retention"
        })

    return insights


# ==========================================
# CAMPAIGNS & MARKETING
# ==========================================

@app.get("/campaigns")
def get_campaigns():
    return campaign_repo.get_campaigns()

@app.get("/campaigns/stats")
def get_campaign_stats():
    return campaign_repo.get_campaign_stats()

class CampaignCreate(BaseModel):
    title: str
    message: str
    segment: str
    schedule_at: str | None = None

@app.post("/campaigns")
def add_campaign(data: CampaignCreate):
    return campaign_repo.create_campaign(
        title=data.title,
        message=data.message,
        segment=data.segment,
        schedule_at=data.schedule_at
    )

# Background scheduler for campaigns
def campaign_scheduler_loop():
    time.sleep(5)
    while True:
        try:
            campaign_repo.send_due_campaigns()
        except Exception as e:
            print(f"[Campaign Scheduler Error] {e}")
        time.sleep(10)

@app.on_event("startup")
def start_scheduler():
    t = threading.Thread(target=campaign_scheduler_loop, daemon=True)
    t.start()
    print("[Campaign Scheduler] Background daemon thread started.")


# ==========================================
# HEATMAP HOTSPOTS
# ==========================================

@app.get("/heatmap/hotspots")
def heatmap_hotspots():
    return [
        {
            "id": "billing",
            "name": "Billing Counters",
            "traffic": "95% Intensity",
            "category": "High Congestion",
        },
        {
            "id": "electronics",
            "name": "Electronics Display (Zone 3)",
            "traffic": "85% Intensity",
            "category": "High Browsing / Low Sales",
        },
        {
            "id": "clothing",
            "name": "Mens & Kids Apparel Section",
            "traffic": "70% Intensity",
            "category": "Steady Conversion",
        },
    ]