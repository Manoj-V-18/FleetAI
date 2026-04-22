# Viva Questions and Answers

1. Why did you use Random Forest?
- It handles non-linear relationships and works well with mixed driving features.

2. How is risk score generated?
- Backend builds trip features, ML predicts 0-100 score, then label Low/Medium/High.

3. Why both rule engine and ML?
- Rules give instant deterministic alerts, ML provides adaptive data-driven risk estimation.

4. What is location risk?
- A normalized factor (0 to 1) representing road and zone danger level.

5. How does real-time update happen?
- Backend emits Socket.IO events and frontend listens for live dashboard refresh.

6. How do you detect fatigue risk?
- Continuous driving duration beyond threshold triggers high-risk fatigue alert.

7. What are limitations?
- Current data is synthetic; production needs real IoT, map APIs, and larger datasets.

8. How can this scale?
- Add Kafka, Redis caching, microservices, and cloud autoscaling.

9. How can accuracy improve?
- Use real historical accident data, feature expansion, and cross-validation tuning.

10. What makes this innovative?
- Hybrid risk engine + real-time alerts + safety gamification + route intelligence.
