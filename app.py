"""Flask application to display BigQuery Release Notes."""

import xml.etree.ElementTree as ET
from datetime import datetime

import requests
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"


def fetch_release_notes():
    """Fetch and parse BigQuery release notes from the Atom XML feed."""
    resp = requests.get(FEED_URL, timeout=30)
    resp.raise_for_status()

    root = ET.fromstring(resp.content)
    ns = {"atom": "http://www.w3.org/2005/Atom"}

    entries = []
    for entry in root.findall("atom:entry", ns):
        title = entry.findtext("atom:title", default="", namespaces=ns).strip()
        link_el = entry.find("atom:link", ns)
        link = link_el.get("href", "") if link_el is not None else ""
        updated = entry.findtext("atom:updated", default="", namespaces=ns).strip()
        content = entry.findtext("atom:content", default="", namespaces=ns).strip()

        # Parse the date for display
        display_date = updated
        try:
            dt = datetime.fromisoformat(updated.replace("Z", "+00:00"))
            display_date = dt.strftime("%B %d, %Y")
        except (ValueError, AttributeError):
            pass

        entries.append(
            {
                "title": title,
                "link": link,
                "updated": updated,
                "display_date": display_date,
                "content": content,
            }
        )

    return entries


@app.route("/")
def index():
    """Serve the main page."""
    return render_template("index.html")


@app.route("/api/releases")
def api_releases():
    """Return release notes as JSON."""
    try:
        entries = fetch_release_notes()
        return jsonify({"status": "ok", "entries": entries})
    except requests.RequestException as exc:
        return jsonify({"status": "error", "message": str(exc)}), 502
    except ET.ParseError as exc:
        return jsonify({"status": "error", "message": f"XML parse error: {exc}"}), 502


if __name__ == "__main__":
    app.run(debug=True, port=5000)
