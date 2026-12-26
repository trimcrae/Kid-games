"""Refresh public Yoto Daily metadata. Never download or host the audio."""
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import json
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

FEED = "https://feeds.acast.com/public/shows/62cebd180ce17d0012d3347b"
OUT = Path(__file__).resolve().parents[1] / "house-test/yoto-daily.json"
DURATION = "{http://www.itunes.com/dtds/podcast-1.0.dtd}duration"


def catalogue(xml):
    channel = ElementTree.fromstring(xml).find("channel")
    if channel is None or channel.findtext("title", "").strip() != "Yoto Daily":
        raise ValueError("Unexpected podcast feed")
    items = {}
    for item in channel.findall("item"):
        title = item.findtext("title", "").strip()
        enclosure = item.find("enclosure")
        if not title or enclosure is None:
            continue
        audio = enclosure.get("url", "").strip()
        try:
            url = urlsplit(audio)
            published = parsedate_to_datetime(item.findtext("pubDate", ""))
        except (ValueError, TypeError, OverflowError):
            continue
        if not published.tzinfo or url.scheme != "https" or not url.hostname:
            continue
        if not enclosure.get("type", "audio/mpeg").startswith("audio/"):
            continue
        items.setdefault(audio, dict(title=title, date=item.findtext("pubDate").strip(),
                                     audio=audio, link=item.findtext("link"),
                                     duration=item.findtext(DURATION)))
    if len(items) < 2:
        raise ValueError("No usable rotation, keeping the last public catalogue")
    return sorted(items.values(), key=lambda e: parsedate_to_datetime(e["date"]), reverse=True)


def main():
    request = Request(FEED, headers={"User-Agent": "Kid-games Yoto Daily public feed reader"})
    with urlopen(request, timeout=45) as response:
        episodes = catalogue(response.read())
    print(f'{len(episodes)} episodes, newest release {episodes[0]["date"]}')
    # Keep the newest episode's original fields for already-open older clients.
    # The daily pick is made in the browser even if this job is delayed.
    previous = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    if previous.get("episodes") == episodes:
        print("Catalogue is current.")
        return
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    content = {**episodes[0], "fetched": now, "episodes": episodes}
    OUT.write_text(json.dumps(content, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
