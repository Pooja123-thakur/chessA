import time
from datetime import datetime, timedelta
import threading
import pytz
import pyttsx3
import speech_recognition as sr
from textblob import TextBlob
from dateutil import parser
import nltk
import re
from googleapiclient.discovery import build
from google.oauth2 import service_account
import speech_recognition as sr
recognizer = sr.Recognizer()
# ========== NLTK Setup ==========
try:
    nltk.data.find("taggers/averaged_perceptron_tagger")
except LookupError:
    nltk.download("averaged_perceptron_tagger")
    nltk.download("punkt")

# ========== Google Calendar Setup ==========
SCOPES = ["https://www.googleapis.com/auth/calendar"]
SERVICE_ACCOUNT_FILE = "cpy.json"

creds = service_account.Credentials.from_service_account_file(
    SERVICE_ACCOUNT_FILE, scopes=SCOPES
)
calendar_service = build("calendar", "v3", credentials=creds)

# ========== Speech + TTS ==========
engine = pyttsx3.init()
engine.setProperty('rate', 170)  # adjust speaking speed if needed

def speak(text):
    """Convert text to speech"""
    print(f"AI: {text}")
    engine.say(text)
    engine.runAndWait()

def listen():
    """Listen to microphone input"""
    recognizer = sr.Recognizer()
    try:
        with sr.Microphone() as source:
            print("Listening...")
            recognizer.adjust_for_ambient_noise(source)
            audio = recognizer.listen(source, timeout=5)
        text = recognizer.recognize_google(audio)
        print(f"You: {text}")
        return text
    except Exception:
        speak("Speech input not available, please type instead.")
        return None

# ========== Google Calendar Functions ==========
def add_task(task_description, due_date=None):
    """Add a new event to Google Calendar"""
    start_time = due_date if due_date else (datetime.now() + timedelta(hours=1))
    end_time = start_time + timedelta(hours=1)

    event = {
        "summary": task_description,
        "start": {"dateTime": start_time.isoformat(), "timeZone": "EST"},
        "end": {"dateTime": end_time.isoformat(), "timeZone": "EST"},
    }
    event = calendar_service.events().insert(
        calendarId="noone91coder@gmail.com", body=event
    ).execute()
    return f"Event created: {event.get('summary')} at {event['start']['dateTime']}"

def list_tasks():
    """List upcoming events"""
    now = datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="noone91coder@gmail.com",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if not events:
        return "No upcoming events found."
    output = []
    for i, event in enumerate(events):
        start = event["start"].get("dateTime", event["start"].get("date"))
        output.append(f"{i+1}. {event['summary']} at {start}")
    return "\n".join(output)


# rescheduling task


def reschedule_task():
    """Reschedule an existing Google Calendar event with proper timezone handling"""
    now = datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="noone91coder@gmail.com",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if not events:
        speak("No upcoming events found.")
        return "No upcoming events found."

    # Speak out all upcoming events with numbers
    speak("Here are your upcoming events. Which one would you like to reschedule?")
    for i, event in enumerate(events, start=1):
        start_str = event["start"].get("dateTime", event["start"].get("date"))
        start_dt = parser.parse(start_str)
        speak(f"Event {i}: {event['summary']} at {start_dt.strftime('%A %I:%M %p')}")
        print(f"{i}. {event['summary']} at {start_dt.strftime('%A %I:%M %p')}")

    # Let the user choose which event to reschedule
    choice_input = listen()
    if not choice_input:
        choice_input = input("Please type the event number: ")

    choice = None
    for word in choice_input.split():
        if word.isdigit():
            choice = int(word) - 1
            break

    if choice is None or not (0 <= choice < len(events)):
        return "Invalid choice."

    event_to_update = events[choice]

    # Ask for new time
    speak("What time would you like to move it to? Please be specific with AM or PM.")
    new_time_input = listen()
    if not new_time_input:
        new_time_input = input("Please type the new time (e.g., 'Monday 5:30 PM'): ")

    try:
        # Parse the new time
        new_start = parser.parse(new_time_input, fuzzy=True)
        
        # Handle AM/PM explicitly
        if "pm" in new_time_input.lower() and new_start.hour < 12:
            new_start = new_start.replace(hour=new_start.hour + 12)
        elif "am" in new_time_input.lower() and new_start.hour == 12:
            new_start = new_start.replace(hour=0)
        
        # Convert to EST timezone (assuming user is in EST)
        est_timezone = pytz.timezone('US/Eastern')
        if new_start.tzinfo is None:
            # If no timezone info, assume local time and convert to EST
            local_tz = pytz.timezone('US/Eastern')  # Change this to your local timezone if different
            new_start = local_tz.localize(new_start).astimezone(est_timezone)
        else:
            # If timezone info exists, convert to EST
            new_start = new_start.astimezone(est_timezone)
            
        print(f"Parsed time (EST): {new_start.strftime('%Y-%m-%d %I:%M %p %Z')}")
        
    except Exception as e:
        print(f"Parse error: {e}")
        return "Sorry, I couldn't understand the new time."

    # Get the original event times in proper timezone
    old_start = parser.parse(event_to_update["start"].get("dateTime", event_to_update["start"].get("date")))
    old_end = parser.parse(event_to_update["end"].get("dateTime", event_to_update["end"].get("date")))
    
    # If the original times don't have timezone info, assume EST
    if old_start.tzinfo is None:
        est_tz = pytz.timezone('US/Eastern')
        old_start = est_tz.localize(old_start)
        old_end = est_tz.localize(old_end)
    
    duration = old_end - old_start
    new_end = new_start + duration

    # Update the event in Google Calendar with proper timezone formatting
    event_to_update["start"]["dateTime"] = new_start.isoformat()
    event_to_update["end"]["dateTime"] = new_end.isoformat()
    event_to_update["start"]["timeZone"] = "America/New_York"  # More specific than just "EST"
    event_to_update["end"]["timeZone"] = "America/New_York"

    updated_event = calendar_service.events().update(
        calendarId="noone91coder@gmail.com", eventId=event_to_update["id"], body=event_to_update
    ).execute()

    speak(f"Rescheduled event: {updated_event['summary']} to {new_start.strftime('%A %I:%M %p')}")
    return f"Rescheduled event: {updated_event['summary']} to {new_start.strftime('%A %I:%M %p')}"









def delete_task(task_index):
    """Delete an event by index"""
    now = datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="noone91coder@gmail.com",
        timeMin=now,
        maxResults=10,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if 0 <= task_index < len(events):
        event_id = events[task_index]["id"]
        removed = events[task_index]["summary"]
        calendar_service.events().delete(
            calendarId="noone91coder@gmail.com", eventId=event_id
        ).execute()
        return f"Deleted event: {removed}"
    return "Invalid event number."

def set_reminder(reminder_text, trigger_time):
    """Local reminder using threading (not Google Calendar alerts)"""
    def reminder():
        time_diff = (trigger_time - datetime.now()).total_seconds()
        if time_diff > 0:
            time.sleep(time_diff)
            speak(f"Reminder: {reminder_text}")

    threading.Thread(target=reminder, daemon=True).start()
    return f"Reminder set for '{reminder_text}' at {trigger_time.strftime('%Y-%m-%d %H:%M')}"

def delete_task_by_day(day_name):
    """Ask user which event to delete from a specific day (with spoken options)"""
    now = datetime.utcnow().isoformat() + "Z"
    events_result = calendar_service.events().list(
        calendarId="noone91coder@gmail.com",
        timeMin=now,
        maxResults=20,
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    if not events:
        speak("No upcoming events found.")
        return "No upcoming events found."

    matched_events = []
    for event in events:
        start_str = event["start"].get("dateTime", event["start"].get("date"))
        start_dt = parser.parse(start_str)
        if start_dt.strftime("%A").lower() == day_name.lower():
            matched_events.append((event, start_dt))

    if not matched_events:
        speak(f"No events found on {day_name}.")
        return f"No events found on {day_name}."

    # Speak all options
    speak(f"You have {len(matched_events)} events on {day_name}.")
    for idx, (event, start_dt) in enumerate(matched_events, 1):
        speak(f"Option {idx}: {event['summary']} at {start_dt.strftime('%I:%M %p')}")
        print(f"{idx}. {event['summary']} at {start_dt.strftime('%I:%M %p')}")

    # Ask user to choose (with voice or typed input)
    max_attempts = 3
    for attempt in range(max_attempts):
        try:
            speak("Please say or type the option number you want to cancel.")
            choice_input = listen()  # Try voice first
            if not choice_input:
                # If voice fails, fall back to typed input
                choice_input = input("Please type the option number: ")
            
            # Extract number from input
            choice = None
            for word in choice_input.split():
                if word.isdigit():
                    choice = int(word) - 1
                    break
            
            if choice is None:
                raise ValueError("No number found")
                
            if 0 <= choice < len(matched_events):
                event_to_delete = matched_events[choice][0]
                calendar_service.events().delete(
                    calendarId="noone91coder@gmail.com", eventId=event_to_delete["id"]
                ).execute()
                speak(f"Deleted event: {event_to_delete['summary']} on {day_name}")
                return f"Deleted event: {event_to_delete['summary']} on {day_name}"
            else:
                speak(f"Please say a number between 1 and {len(matched_events)}.")
        except Exception as e:
            print(f"Error: {e}")
            remaining_attempts = max_attempts - attempt - 1
            if remaining_attempts > 0:
                speak(f"I didn't understand. {remaining_attempts} attempts remaining. Please try again.")
            else:
                speak("Too many failed attempts. Cancelling deletion.")
                return "Deletion cancelled."

                
def parse_command(user_input):
    """Parse natural language commands"""
    try:
        parsed_date = parser.parse(user_input, fuzzy=True)
    except:
        parsed_date = None

    blob = TextBlob(user_input.lower())
    words = blob.words
    tags = blob.tags

    verbs = [word for word, pos in tags if pos.startswith("VB")]
    nouns = [word for word, pos in tags if pos.startswith("NN")]
    numbers = [int(word) for word in words if word.isdigit()]

    # ✅ check rescheduling first (so "reschedule" isn't mistaken for "schedule")
    if any(word in verbs for word in ["reschedule", "move", "shift"]):
        return "reschedule_task", None

    # scheduling
    schedule_phrases = ["schedule", "set up", "arrange", "plan", "need to", "want to", "add"]
    if any(phrase in user_input.lower() for phrase in schedule_phrases):
        # remove keywords but keep the real description
        event_desc = re.sub(
            r"\b(schedule|set up|arrange|plan|need to|want to|add|task|on|for|at)\b",
            "",
            user_input,
            flags=re.IGNORECASE,
        )
        event_desc = " ".join(event_desc.split()).strip()
        return "add_task", {"task_description": event_desc or "Untitled Event", "due_date": parsed_date}

    # listing
    if "list" in verbs and "task" in nouns:
        return "list_tasks", None

    # deleting
    if any(word in verbs for word in ["delete", "remove", "cancel"]):
        for day in ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]:
            if day in user_input.lower():
                return "delete_task_by_day", {"day_name": day}
        if numbers:
            return "delete_task", {"task_index": numbers[0]-1}
        return "delete_task", {"task_index": 0}

    # reminders
    if "remind" in verbs:
        if numbers:
            delay = numbers[0]
            reminder_text = " ".join(
                [word for word in words if word not in ["remind", "me", "in", str(delay)]]
            )
            trigger_time = datetime.now() + timedelta(minutes=delay)
            return "set_reminder", {"reminder_text": reminder_text, "trigger_time": trigger_time}

    if "time" in nouns:
        return "get_time", None

    return "unknown", None

# ========== Intent Handler ==========
def handle_command(intent, params):
    if intent == "add_task":
        return add_task(params["task_description"], params.get("due_date"))
    elif intent == "list_tasks":
        return list_tasks()
    elif intent == "delete_task_by_day":
        return delete_task_by_day(params["day_name"])
    elif intent == "delete_task":
        return delete_task(params["task_index"])
    elif intent == "reschedule_task":
        return reschedule_task()
    elif intent == "set_reminder":
        return set_reminder(params["reminder_text"], params["trigger_time"])
    elif intent == "get_time":
        return f"The current time is {datetime.now().strftime('%H:%M:%S')}"
    else:
        return "Sorry, I didn't understand that. Could you rephrase?"

# ========== Main Loop ==========
def main():
    speak("Hello!")
    while True:
        try:
            use_voice = input("Use voice? (y/n): ").lower() == "y"
            user_input = listen() if use_voice else input("You: ")

            if not user_input:
                continue

            if user_input.lower() in ["exit", "quit", "bye"]:
                speak("Goodbye!")
                break

            intent, params = parse_command(user_input)
            response = handle_command(intent, params)
            speak(response)
        except KeyboardInterrupt:
            speak("Goodbye!")
            break

if __name__ == "__main__":
    main()
