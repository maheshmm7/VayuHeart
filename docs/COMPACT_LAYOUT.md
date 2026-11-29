# Fixed viewport layout — 28 November 2026

Historical record: this describes an earlier interface. The current app no longer uses six setup sections or manual AQI scenarios. See the current README and application for the present journey.

The application document is fixed to the viewport. A six-section setup and paged result views keep navigation, text and inputs at their natural size. The AQI card sits beside setup on desktop and becomes compact on a phone. Family and Community selection is in the People section. The sections are accessible through a native selector and Previous/Next buttons, with focus moved to the selected section.

The scenario and AQI menus overlay the header, close with Escape and do not resize the content. Result pages include actions, safety, indoor guidance, impact, community calculations, sources and limitations. The overview gives a short action preview on larger screens. A compact phone can still reach the full explanation in its own section.

Normal tested viewports have zero document overflow and no scaling. A section keeps an internal overflow fallback for longer unforeseen model text, extreme zoom or a shorter viewport; otherwise content could become inaccessible. The user-facing page itself does not scroll.

Browser measurements, tested sizes, remaining limitations and automated evidence are in [UI_VERIFICATION_2026-11-28.md](UI_VERIFICATION_2026-11-28.md). The work is local and has not been deployed.
