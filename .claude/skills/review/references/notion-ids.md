# Notion Database & Page IDs

## Databases

| Database | Collection URL |
|----------|---------------|
| Reflections of Mind (daily reflections) | `collection://1f432572-0dee-80da-978d-000b6e8520ed` |
| Weekly Reviews (review output) | `collection://2e532572-0dee-80f3-b121-000bace2a718` |

## Pages

| Page | ID |
|------|-----|
| Goals | `2e132572-0dee-8083-b77c-fdba20e5576c` |
| What Do I Want | `2fe325720dee8040b1afddaf70d4144e` |
| Strengths/Weaknesses | `2fe325720dee807896f5c88524e9d8c3` |
| Life Design | `2fc32572-0dee-80eb-8603-c98a9d5782ee` |

## Weekly Reviews DB Schema

| Property | Type |
|----------|------|
| Name | title |
| Feedback | text |
| Key Learnings to Take Into Next Week | text |
| Next Week Goals | text |

## Notion MCP Filter Syntax

Search with date range:
```json
{
  "query": "reflection",
  "data_source_url": "collection://1f432572-0dee-80da-978d-000b6e8520ed",
  "filters": {
    "created_date_range": {
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD"
    }
  }
}
```

**Note:** Notion MCP only supports `created_date_range`, not modified date.
