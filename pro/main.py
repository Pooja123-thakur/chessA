import os
import pickle
import datetime
import pytz
import speech_recognition as sr
import pyttsx3
from dateutil import parser
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
import re
# -------------------- Google Calendar Setup --------------------
SCOPES = ["https://www.googleapis.com/auth/calendar"]
creds = None

if os.path.exists("token.pkl"):
    with open("token.pkl", "rb") as token:
        creds = pickle.load(token)

if not creds or not creds.valid:
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
    else:
        flow = InstalledAppFlow.from_client_secrets_file("credentials.json", SCOPES)
        creds = flow.run_local_server(port=0)
    with open("token.pkl", "wb") as token:
        pickle.dump(creds, token)

calendar_service = build("calendar", "v3", credentials=creds)

# -------------------- Voice Assistant Setup --------------------
engine = pyttsx3.init()
r = sr.Recognizer()

def speak(text):
    print("AI:", text)
    engine.say(text)
    engine.runAndWait()

def listen():
    with sr.Microphone() as source:
        print("Listening...")
        audio = r.listen(source)
    try:
        query = r.recognize_google(audio)
        print("You:", query)
        return query.lower()
    except:
        return ""

# -------------------- Calendar Functions --------------------
def add_task(summary, start_time, duration_minutes=60):
    event = {
        "summary": summary,
        "start": {"dateTime": start_time.isoformat(), "timeZone": "Asia/Kolkata"},
        "end": {
            "dateTime": (start_time + datetime.timedelta(minutes=duration_minutes)).isoformat(),
            "timeZone": "Asia/Kolkata",
        },
    }
    created_event = calendar_service.events().insert(
        calendarId="primary", body=event
    ).execute()
    return f"Event created: {created_event['summary']} at {start_time}"

def list_tasks():
    now = datetime.datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="primary",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if not events:
        return "No upcoming events found."

    tasks = []
    for i, event in enumerate(events):
        start = event["start"].get("dateTime", event["start"].get("date"))
        tasks.append(f"{i+1}. {event['summary']} at {start}")
    return "\n".join(tasks)

def delete_task(task_index):
    now = datetime.datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="primary",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if 0 <= task_index < len(events):
        calendar_service.events().delete(
            calendarId="primary", eventId=events[task_index]["id"]
        ).execute()
        return "Event deleted successfully."
    return "Invalid event number."

def reschedule_task(task_index, new_time):
    """Reschedule event by index to a new datetime"""
    now = datetime.datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="primary",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if 0 <= task_index < len(events):
        event = events[task_index]
        duration = parser.parse(event["end"]["dateTime"]) - parser.parse(event["start"]["dateTime"])
        new_start = new_time
        new_end = new_start + duration

        event["start"]["dateTime"] = new_start.isoformat()
        event["start"]["timeZone"] = "Asia/Kolkata"
        event["end"]["dateTime"] = new_end.isoformat()
        event["end"]["timeZone"] = "Asia/Kolkata"

        updated_event = calendar_service.events().update(
            calendarId="primary", eventId=event["id"], body=event
        ).execute()

        return f"Rescheduled '{updated_event['summary']}' to {new_start.strftime('%Y-%m-%d %H:%M')}"
    return "Invalid event number."

def reschedule_task_by_day(day_name, new_time):
    """Reschedule event on a given weekday to a new datetime"""
    now = datetime.datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="primary",
        timeMin=now,
        maxResults=20,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    matched_events = []
    for event in events:
        start = parser.parse(event["start"].get("dateTime", event["start"].get("date")))
        if start.strftime("%A").lower() == day_name.lower():
            matched_events.append(event)

    if not matched_events:
        return f"No events found on {day_name}."

    # Take first event of that day
    event_to_update = matched_events[0]
    duration = parser.parse(event_to_update["end"]["dateTime"]) - parser.parse(event_to_update["start"]["dateTime"])
    new_start = new_time
    new_end = new_start + duration

    event_to_update["start"]["dateTime"] = new_start.isoformat()
    event_to_update["start"]["timeZone"] = "Asia/Kolkata"
    event_to_update["end"]["dateTime"] = new_end.isoformat()
    event_to_update["end"]["timeZone"] = "Asia/Kolkata"

    updated_event = calendar_service.events().update(
        calendarId="primary", eventId=event_to_update["id"], body=event_to_update
    ).execute()

    return f"Rescheduled '{updated_event['summary']}' from {day_name} to {new_start.strftime('%Y-%m-%d %H:%M')}"

# -------------------- NLP Parsing --------------------
# -------------------- NLP Parsing --------------------
def parse_command(user_input):
    if not user_input:
        return "unknown", None

    try:
        parsed_date = parser.parse(user_input, fuzzy=True)
        # Fix AM/PM issue: if 'pm' is mentioned but parser gave AM, add 12 hours
        if parsed_date and "pm" in user_input.lower() and parsed_date.hour < 12:
            parsed_date += datetime.timedelta(hours=12)
        # Localize to Asia/Kolkata timezone if naive
        tz = pytz.timezone("Asia/Kolkata")
        if parsed_date and parsed_date.tzinfo is None:
            parsed_date = tz.localize(parsed_date)
    except:
        parsed_date = None

    if "list" in user_input:
        return "list_tasks", None

    if any(word in user_input for word in ["delete", "remove"]):
        numbers = [int(word) for word in user_input.split() if word.isdigit()]
        if numbers:
            return "delete_task", {"task_index": numbers[0]-1}

    if any(word in user_input for word in ["reschedule", "postpone", "move", "change"]):
        for day in ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]:
            if day in user_input.lower():
                return "reschedule_task_by_day", {"day_name": day, "new_time": parsed_date}

        numbers = [int(word) for word in user_input.split() if word.isdigit()]
        if numbers:
            return "reschedule_task", {"task_index": numbers[0]-1, "new_time": parsed_date}

    schedule_phrases = ["schedule", "set up", "arrange", "plan", "need to", "want to", "add"]
    if any(phrase in user_input.lower() for phrase in schedule_phrases):
        event_desc = re.sub(
            r"\b(schedule|set up|arrange|plan|need to|want to|add|task|on|for|at)\b",
            "",
            user_input,
            flags=re.IGNORECASE,
        )
        event_desc = " ".join(event_desc.split()).strip()
        # Default date is 1 hour from now with timezone
        if not parsed_date:
            parsed_date = pytz.timezone("Asia/Kolkata").localize(datetime.datetime.now() + datetime.timedelta(hours=1))
        return "add_task", {"task_description": event_desc or "Untitled Event", "due_date": parsed_date}

    return "unknown", None

# -------------------- Intent Handler --------------------
def handle_command(intent, params):
    if intent == "list_tasks":
        return list_tasks()
    elif intent == "delete_task":
        return delete_task(params["task_index"])
    elif intent == "reschedule_task":
        return reschedule_task(params["task_index"], params["new_time"])
    elif intent == "reschedule_task_by_day":
        return reschedule_task_by_day(params["day_name"], params["new_time"])
    elif intent == "add_task":
        return add_task(params["task_description"], params["due_date"])
    else:
        return "Sorry, I didn't understand that."

# -------------------- Main Loop --------------------
if __name__ == "__main__":
    while True:
        speak("Use voice? (y/n):")
        choice = input("Use voice? (y/n): ")

        if choice.lower() == "y":
            query = listen()
        else:
            query = input("You: ")

        if "exit" in query or "quit" in query:
            speak("Goodbye!")
            break

        intent, params = parse_command(query)
        response = handle_command(intent, params)
        speak(response)
