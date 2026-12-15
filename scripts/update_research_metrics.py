"""Refresh public academic statistics; only the API key is private."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'docs/assets/data/research-metrics.json'
PROFILE_ID = 'EpEnxlMAAAAJ'
PROFILE_URL = f'https://scholar.google.com/citations?user={PROFILE_ID}&hl=en'


def rows(counts):
    return [{'year': year, 'count': count} for year, count in sorted(counts.items())]


def curated(text, heading):
    matches = re.split(r'^##\s+', text, flags=re.M)
    section = next((s for s in matches[1:] if s.splitlines()[0].strip() == heading), None)
    if section is None:
        raise ValueError(f'Missing Publications heading: {heading}')
    blocks = re.findall(r'<div\s+class="pub"[^>]*>(.*?)</div>', section, flags=re.S)
    if not blocks:
        raise ValueError(f'No publication entries under {heading}')
    years = Counter()
    for block in blocks:
        # Bibliographic years are normally in the final line. Ignore DOI text.
        clean = re.sub(r'`[^`]*`', '', block)
        found = re.search(r'\b((?:19|20)\d{2})\b', clean.strip().splitlines()[-1])
        # For a conference title with a year, use the last bibliographic year.
        candidates = re.findall(r'\b((?:19|20)\d{2})\b', clean.strip().splitlines()[-1])
        if found and candidates:
            years[int(candidates[-1])] += 1
    return {'total': len(blocks), 'years': rows(years), 'unknown_year': len(blocks)-sum(years.values())}


def request_page(key, start):
    params = dict(engine='google_scholar_author', author_id=PROFILE_ID, hl='en', num=100, start=start, api_key=key)
    try:
        with urlopen('https://serpapi.com/search.json?' + urlencode(params), timeout=50) as response:
            data = json.load(response)
    except HTTPError as exc:
        # HTTP status is safe to log; the URL and key are not.
        raise RuntimeError(f'SerpApi HTTP status {exc.code}') from None
    except Exception as exc:
        raise RuntimeError(f'Scholar request failed ({type(exc).__name__})') from None
    if data.get('error') or data.get('search_metadata', {}).get('status') not in (None, 'Success'):
        raise RuntimeError('Scholar provider returned an unsuccessful result')
    return data


def integer(value):
    if isinstance(value, int) and not isinstance(value, bool) and value >= 0:
        return value
    if isinstance(value, str) and re.fullmatch(r'\d[\d,]*', value):
        return int(value.replace(',', ''))
    raise ValueError('Missing or invalid numeric field')


def scholar(key, fetch=request_page):
    first = fetch(key, 0)
    if not first.get('author', {}).get('name'):
        raise ValueError('Missing Scholar author record')
    metrics = {k: v for item in first['cited_by']['table'] for k, v in item.items()}
    total = integer(metrics['citations']['all'])
    citation_years = {integer(r['year']): integer(r['citations']) for r in first['cited_by'].get('graph', [])}
    articles = {}
    start, page = 0, first
    for _ in range(20):
        batch = page.get('articles')
        if not isinstance(batch, list) or (start == 0 and not batch):
            raise ValueError('Missing Scholar articles')
        for a in batch:
            title = a.get('title')
            if not isinstance(title, str) or not title.strip():
                raise ValueError('Missing Scholar article title')
            ident = a.get('citation_id') or (title.casefold(), str(a.get('year', '')))
            articles[ident] = a
        if not page.get('serpapi_pagination', {}).get('next') and len(batch) < 100:
            break
        if not batch:
            break
        start += len(batch)
        page = fetch(key, start)
    else:
        raise ValueError('Scholar pagination limit exceeded; refusing partial update')
    years = Counter()
    for a in articles.values():
        try:
            year = integer(a.get('year'))
            if 1900 <= year <= datetime.now(timezone.utc).year + 1:
                years[year] += 1
        except ValueError:
            pass
    return {
        'profile_url': PROFILE_URL, 'updated_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'citations': {'total': total, 'years': rows(citation_years)},
        'h_index': integer(metrics['h_index']['all']), 'i10_index': integer(metrics['i10_index']['all']),
        'publications': {'total': len(articles), 'years': rows(years), 'unknown_year': len(articles)-sum(years.values())},
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--local-only', action='store_true', help='Refresh curated counts without contacting Scholar')
    parser.add_argument('--require-scholar', action='store_true', help='Exit nonzero if Scholar refresh fails')
    args = parser.parse_args()
    if args.local_only and args.require_scholar:
        parser.error('--local-only and --require-scholar are incompatible')
    data = json.loads(OUTPUT.read_text(encoding='utf-8')) if OUTPUT.exists() else {'scholar': None, 'manual_citations': 153}
    source = (ROOT / 'docs/publications.md').read_text(encoding='utf-8')
    data['peer_reviewed'] = curated(source, 'Peer-Reviewed Journal Articles & Proceedings')
    data['conference_talks'] = curated(source, 'Conference Presentations')
    key = os.environ.get('SERPAPI_API_KEY')
    failed = False
    if not args.local_only:
        if not key:
            failed = True
            print('::warning::SERPAPI_API_KEY not configured. Preserving existing Scholar data.')
        else:
            try:
                data['scholar'] = scholar(key)
            except Exception as exc:
                detail = str(exc) if isinstance(exc, RuntimeError) else type(exc).__name__
                print(f'::warning::Scholar refresh failed ({detail}); preserving last successful snapshot.')
                failed = True
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUTPUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    tmp.replace(OUTPUT)
    print('Curated publication and conference counts refreshed. Scholar snapshot '+('available.' if data.get('scholar') else 'not yet available.'))
    if failed:
        # A transient provider error should not prevent the site publishing old data.
        print('Check the GitHub Actions warning and provider dashboard.')
    return 1 if failed and args.require_scholar else 0


if __name__ == '__main__':
    sys.exit(main())
