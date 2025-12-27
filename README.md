# Fault-Tolerant Data Ingestor - Submission

## Answers to Assignment Questions

### 1. What assumptions did you make?
* **Deduplication Strategy:** Since no unique `event_id` is provided, I assumed that a 1:1 identical JSON payload (including timestamp) from the same source constitutes a retry.
* **Schema Flexibility:** I assumed that while field names change (e.g., `amount` vs `amt`), the core "intent" of the data remains numeric for aggregation.
* **Storage:** For this 60-min task, I assumed an in-memory store is sufficient to demonstrate the logic, though a persistent DB would be used in production.

### 2. How does your system prevent double counting?
* I implemented **Content-Based Deduplication**. The system generates a SHA-256 hash of the entire raw request. Before processing, it checks if this hash exists in the `processedEvents` index. If it exists, the system returns a 200 OK but skips the aggregation logic.

### 3. What happens if the database fails mid-request?
* The system uses a "Try-Catch" block to simulate **Atomic Transactions**. The event is only added to the "Processed" list AFTER all validation and aggregation updates are prepared. If an error occurs (or the `simulateFailure` flag is on), the catch block logs the error, and no changes are committed to the state, ensuring consistency.

### 4. What would break first at scale?
* **Memory & Lookup Speed:** The in-memory Map will eventually exceed RAM. 
* **The Solution:** I would move the Idempotency Keys to a **Redis cache** with a 24-hour TTL (Time-To-Live) and move the processed events to a distributed DB (like PostgreSQL or DynamoDB) with indexing on the hash column.