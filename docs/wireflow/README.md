# 와이어플로우 점검 기록

2026-12-10 도름스 오락실 플레이 점검(wireflow-review 스킬) 기록이다.

- `2026-12-10-baseline.flow.json`: 고치기 전 운영본을 학생처럼 끝까지 해 본 흐름이다. 막힌 곳과 고칠 안이 들어 있다.
- `2026-12-10-fixed.flow.json`: 고친 뒤 다시 해 본 흐름이다. `review.changeRequests`에 항목마다 원래 문제와 확인 결과가 있다.
- HTML은 JSON에서 다시 만든다(저장소에는 넣지 않는다).

```bash
node /Volumes/T7/_ai-settings/agents/skills/wireflow-review/scripts/wireflow.cjs build docs/wireflow/2026-12-10-fixed.flow.json docs/wireflow/2026-12-10-fixed.html
```
