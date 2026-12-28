"""Exercise actual website routes with isolated state and no provider calls."""

import os
import runpy
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

SITES = [
    "build a website for acme dental in newark nj",
    "rebuild acmeroofing.com",
    "make me a site for my plumbing business",
    "i need a website for my nonprofit",
    "create a landing page for my law firm",
    "design a website for my bakery",
    "i want a website for my church",
    "clone and improve competitor.com",
    "make me a website for my restaurant",
    "set up a website for my dental practice",
    "build me a site for my gym",
    "we need a site for my law office",
    "build a site for my business",
    "build a site from the logo registry",
    "rebuild our website",
    "make a website for my bakery",
    "generate a website for our team",
    "redesign https://example.org/menu",
    "create a website",
    "website-build",
    "make me a landing page",
]

NARROW = [
    "Read the logo registry",
    "Inspect theme.tools exports",
    "Rebuild the database index",
    "Optimize the SQL query",
    "Enhance the terminal logger",
    "Modernize the parser",
    "Benchmark the sorting algorithm",
    "Show the Google Maps panel",
    "Compare competitor pricing",
    "Implement a new feature",
    "Review ProjectSites API usage",
    "Update the website favicon",
    "Translate the privacy policy",
]


def main():
    root = Path(__file__).resolve().parents[1]
    failures = []
    with TemporaryDirectory() as folder:
        project = Path(folder) / "blank"
        project.mkdir()
        os.environ.update(
            AGENT_SKILLS_ROOT=str(root),
            AGENT_SKILLS_STATE_ROOT=folder,
            AGENT_SKILLS_DISABLE_EMBEDDINGS="1",
            AGENT_SKILLS_TELEMETRY_PATH="",
        )
        for budget in (54000, 200000):
            os.environ["EMDASH_ROUTER_BUDGET"] = str(budget)
            router = runpy.run_path(str(root / "bin/skill-router.py"))
            required = {
                "rules/website-build-manifest",
                "02-goal-and-brief",
                "16-cinematic-website-prime-directive",
                "rules/website-build-doctrine",
                "rules/competitor-research",
                "rules/verification-loop",
                "rules/projectsites-cloudflare-first",
            }
            with closing(sqlite3.connect(":memory:")) as db:
                router["cmd_sync_metadata"](quiet=True, snapshot=db)

                def route(prompt, router=router):
                    return router["_route_snapshot"](db, prompt, str(project), False, "", "", None, "initial", True)

                rebuild_guides = {
                    "16-cinematic-website-prime-directive",
                    "rules/competitor-research",
                    "rules/source-site-enhancement",
                    "rules/website-build-doctrine",
                }
                for prompt in SITES + NARROW:
                    result = route(prompt)
                    active = result["fingerprint"]["is_website_build"]
                    missing = required.difference(result["shortlist"])
                    expanded = any(row["reason"] == "pack:website-build" for row in result["selected"])
                    if prompt in SITES:
                        ok = active and not missing
                    else:
                        direct = set(router["match_triggers"](prompt, db)) & rebuild_guides
                        expected = {"rules/competitor-research"} if prompt == "Compare competitor pricing" else set()
                        if direct != expected:
                            failures.append((budget, prompt, sorted(direct)))
                        ok = not active and not expanded
                    if not ok or result["total_tokens"] > budget or result["budget"] != budget:
                        failures.append((budget, prompt, active, sorted(missing) if prompt in SITES else expanded))
                for prompt in (
                    "Optimize the website",
                    "Enhance my site",
                    "Modernize our website",
                    "Clone site",
                    "Optimize example.org",
                    "Rebuild https://example.org",
                ):
                    result = route(prompt)
                    if "rules/source-site-enhancement" not in result["shortlist"]:
                        failures.append((budget, prompt, "source guidance absent from shortlist"))
                    if "rules/source-site-enhancement" not in router["match_triggers"](prompt, db):
                        failures.append((budget, prompt, "missing source guidance"))
                marker = project / "_brand.json"
                marker.write_text("{}")
                if not route("Read the logo registry")["fingerprint"]["is_website_build"]:
                    failures.append((budget, "lost project marker"))
                marker.unlink()
    print(
        f"Website routing across two budgets, {len(SITES)} build prompts, {len(NARROW)} narrow prompts, "
        f"one project marker, {len(failures)} failures"
    )
    for failure in failures:
        print(failure)
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
