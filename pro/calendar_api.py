from googleapiclient.discovery import build
from google.oauth2 import service_account
from datetime import datetime

SCOPES = ["https://www.googleapis.com/auth/calendar"]
SERVICE_ACCOUNT_FILE = "credentials.json"

creds = service_account.Credentials.from_service_account_file(
    SERVICE_ACCOUNT_FILE, scopes=SCOPES
)
service = build("calendar", "v3", credentials=creds)

def create_event(summary, start_time, end_time, location=None):
    event = {
        "summary": summary,
        "start": {"dateTime": start_time, "timeZone": "Asia/Kolkata"},
        "end": {"dateTime": end_time, "timeZone": "Asia/Kolkata"},
        "reminders": {
            "useDefault": False,
            "overrides": [
                {"method": "email", "minutes": 30},   # email reminder
                {"method": "popup", "minutes": 10},   # optional popup
            ],
        },
    }
    if location:
        event["location"] = location

    event = service.events().insert(
        calendarId="noone91coder@gmail.com", body=event
    ).execute()
    return event.get("htmlLink")


def list_events():
    now = datetime.utcnow().isoformat() + "Z"
    events_result = service.events().list(
        calendarId="noone91coder@gmail.com", timeMin=now,
        maxResults=10, singleEvents=True, orderBy="startTime"
    ).execute()
    return events_result.get("items", [])
