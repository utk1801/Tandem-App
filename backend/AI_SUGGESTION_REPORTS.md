# Review Android AI suggestion reports

The Android app exposes **Report suggestion** on Date Night ideas and natural-language list results when they came from the AI provider. Built-in fallback results do not get a report ID.

In Supabase, open **Table Editor → ai_suggestion_reports**. Filter for empty `reviewed_at` and sort by `created_at` to see outstanding reports. Review the selected suggestion and any reason, then set `reviewed_at` to the time of review. Use recurring issues to improve prompts or safeguards. Treat suggestions and reasons as private user-supplied content.

The deployment uses the Android AI reporting section of [supabase_schema.sql](../supabase_schema.sql). Apply it before deploying the report endpoint. The mobile app can submit reports only through the authenticated backend. The queue is accessible to authorized Supabase operators. Retrying a report from the same account and suggestion returns success without adding a duplicate. Account deletion cascades to the reporter’s queue entries.
