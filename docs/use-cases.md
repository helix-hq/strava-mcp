# What Can You Do With This?

Once connected, your MCP client (Claude Desktop, Claude Code, etc.) can interact with your Strava data conversationally. Here are some examples of what you can ask.

## Training analysis

- "How far did I run this week?"
- "Show me my last 10 rides and compare average speeds"
- "What's my heart rate zone distribution for yesterday's run?"
- "Plot my power output over my last cycling activity" (with a client that supports charts)
- "Which of my recent runs had the best pace?"
- "Compare my year-to-date stats to last year"

## Activity deep dives

- "Break down my last marathon by lap splits"
- "Show me the elevation profile of my last hike" (via activity streams)
- "What was my cadence like during the second half of my ride?"
- "Who commented on my last activity?"
- "List everyone who gave kudos on my weekend run"

## Segment exploration

- "Find popular cycling segments near Barcelona"
- "What are my best times on segment X?"
- "Show me all my efforts on my local hill climb segment and how they compare"
- "Which of my starred segments have I not ridden recently?"

## Routes and planning

- "List all my saved routes"
- "Show me the elevation data for route X"
- "Which of my routes is the longest?"

## Gear tracking

- "How many miles are on my running shoes?" (via gear details linked to activities)
- "What gear did I use for my last ride?"

## Club activity

- "What have members of my club been up to this week?"
- "Who's in my cycling club?"
- "Show me recent club activities sorted by distance"

## Activity management (requires `--write`)

- "Log a 30-minute yoga session I did this morning"
- "Update yesterday's run description to include race notes"
- "Change my last activity's sport type from Run to Trail Run"
- "Star that segment I just asked about"

## Combining tools

The real power is in combining multiple tools in a single conversation:

- "Get my last 5 activities, then show me the heart rate streams for the one with the highest average speed"
- "Find segments near my location, check my efforts on each, and tell me which ones I'm improving on"
- "Compare my running stats this year vs last year and summarize the trends"
- "Look at my last month of activities and tell me if I'm overtraining based on frequency and heart rate zones"

## Strava API limits

The Strava API enforces rate limits: 100 requests per 15 minutes and 1,000 per day. Each tool call typically makes one API request. If you hit the limit, the server will return Strava's rate limit error and you'll need to wait before making more requests.
