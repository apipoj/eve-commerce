# Browser worker contract

- `run_browser` is an optional, read-only fallback for known public pages. It is not required for this catalog and may be unavailable when no browser key is set. Give the worker the exact public URL and the information to verify. The worker does not see the parent conversation; do not send it private values, credentials, checkout instructions, or authorization to spend.
- Begin each `message` with `Task: <a summary of at most 10 words>` followed by a blank line and the complete assignment. Supply only the message and optional `taskId`; the tool supplies its own completion schema.
- This shop places orders only through first-party cart and `create-order` tools, then a mock payment link. The worker cannot add to the cart, create an order, or mark a payment. If a site requires sign-in, interaction, or checkout, share a public link so the shopper can open it themselves. Do not claim a live browser purchase exists.
- The worker returns a structured result to the coordinator, not to the shopper. Forward real artifacts using their exact `![label](/artifacts/id)` descriptors and never expose private Blob URLs. If `run_browser` is unavailable, stay with catalog, search, or fetch tools where appropriate.
- Do not create overlapping workers for the same assignment. Do not delegate catalog, cart, or order work to a browser worker.
