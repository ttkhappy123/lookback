from openai import OpenAI
from app.config import settings
from app.models.schemas import BulletResponse
import json


client = OpenAI(api_key=settings.openai_api_key)


PROMPTS = {
    "walkthrough": """Extract key accomplishments and activities from this transcript as bullet points.
Return a JSON array of strings, each being a concise bullet point.
Focus on what was done, completed, or worked on.
Example output: ["Completed the API integration", "Fixed login bug", "Attended sprint planning"]""",

    "todo": """Extract action items and future tasks from this transcript as bullet points.
Return a JSON array of strings, each being a concise bullet point.
Focus on what needs to be done, follow-ups, and planned work.
Example output: ["Review PR from John", "Update documentation", "Schedule meeting with design team"]""",

    "shoutout": """Extract highlights, wins, and acknowledgments from this transcript as bullet points.
Return a JSON array of strings, each being a concise bullet point.
Focus on positive moments, thanks, and achievements worth noting.
Example output: ["Shipped feature ahead of schedule", "Thanks to Sarah for debugging help", "Got positive feedback from client"]"""
}


async def process_transcript(transcript: str, question_type: str) -> list[str]:
    """Process a transcript into structured bullet points using GPT."""
    if question_type not in PROMPTS:
        raise ValueError(f"Invalid question type: {question_type}")

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": PROMPTS[question_type]},
            {"role": "user", "content": transcript}
        ],
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    result = json.loads(content)

    # Handle both {"bullets": [...]} and direct array responses
    if isinstance(result, list):
        return result
    elif "bullets" in result:
        return result["bullets"]
    elif "items" in result:
        return result["items"]
    else:
        # Try to find any array in the response
        for value in result.values():
            if isinstance(value, list):
                return value
        return []


async def generate_rollup(
    bullets_by_type: dict[str, list[str]],
    period_type: str
) -> dict[str, list[str]]:
    """Generate a rollup summary from aggregated bullets."""

    period_label = "week" if period_type == "weekly" else "month"

    prompt = f"""Summarize and consolidate these daily bullet points into a {period_label}ly summary.

WALKTHROUGH (daily accomplishments):
{json.dumps(bullets_by_type.get('walkthrough', []), indent=2)}

TODO (tasks and action items):
{json.dumps(bullets_by_type.get('todo', []), indent=2)}

SHOUTOUT (highlights and wins):
{json.dumps(bullets_by_type.get('shoutout', []), indent=2)}

Return a JSON object with three arrays:
- "accomplishments": Key achievements consolidated from walkthrough bullets (5-10 items)
- "tasks": Summary of task status - completed, in-progress, and upcoming (5-10 items)
- "highlights": Notable wins and acknowledgments from shoutouts (3-5 items)

Consolidate similar items, remove duplicates, and prioritize the most significant items."""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a helpful assistant that summarizes work accomplishments."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    result = json.loads(content)

    return {
        "accomplishments": result.get("accomplishments", []),
        "tasks": result.get("tasks", []),
        "highlights": result.get("highlights", [])
    }
