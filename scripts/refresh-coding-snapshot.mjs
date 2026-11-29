#!/usr/bin/env node
import { readFile, writeFile, rename } from 'node:fs/promises';

const snapshotPath = new URL('../src/data/coding-snapshot.json', import.meta.url);
const temporaryPath = new URL('./coding-snapshot.json.tmp', snapshotPath);
const existing = JSON.parse(await readFile(snapshotPath, 'utf8'));
const { username, profileUrl } = existing;

const query = `
query PortfolioStats($username: String!) {
  matchedUser(username: $username) {
    username
    submitStatsGlobal {
      acSubmissionNum { difficulty count }
    }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
    topPercentage
  }
  userContestRankingHistory(username: $username) {
    attended
    rating
    ranking
    contest { title startTime }
  }
}
`;

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isRating = (value) => Number.isFinite(value) && value >= 0;

try {
  const response = await fetch('https://leetcode.com/graphql/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Referer: profileUrl },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ query, variables: { username } }),
  });
  if (!response.ok) throw new Error(`LeetCode returned HTTP ${response.status}`);

  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors[0].message);
  if (data?.matchedUser?.username?.toLowerCase() !== username.toLowerCase()) {
    throw new Error(`Public profile "${username}" was not returned`);
  }

  const submissions = data.matchedUser.submitStatsGlobal?.acSubmissionNum;
  const counts = new Map(submissions?.map(({ difficulty, count }) => [difficulty, count]));
  const [totalSolved, easySolved, mediumSolved, hardSolved] =
    ['All', 'Easy', 'Medium', 'Hard'].map((difficulty) => counts.get(difficulty));
  const contest = data.userContestRanking;
  const history = data.userContestRankingHistory;
  if (![totalSolved, easySolved, mediumSolved, hardSolved].every(isCount) || !Array.isArray(history)) {
    throw new Error('LeetCode returned incomplete solved totals or contest history');
  }
  if (contest === undefined || (contest !== null && (
    !isCount(contest.attendedContestsCount) || !isRating(contest.rating)
  ))) {
    throw new Error('LeetCode returned incomplete contest statistics');
  }

  const attended = history.filter((row) => row.attended);
  if (attended.some((row) =>
    !isRating(row.rating) || !isCount(row.contest?.startTime) || !row.contest?.title
  )) {
    throw new Error('LeetCode returned an incomplete attended contest');
  }
  const contestHistory = attended
    .sort((a, b) => a.contest.startTime - b.contest.startTime)
    .map(({ contest: event, rating, ranking }) => ({
      title: event.title,
      date: new Date(event.startTime * 1000).toISOString().slice(0, 10),
      rating: Math.round(rating),
      ranking: isCount(ranking) && ranking > 0 ? ranking : null,
    }));

  const updated = {
    ...existing,
    status: 'fresh',
    statusReason: 'Synced from the public LeetCode profile.',
    updatedAt: new Date().toISOString(),
    metrics: {
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      contestRating: contest?.rating ? Math.round(contest.rating) : null,
      peakContestRating: contestHistory.length ? Math.max(...contestHistory.map(({ rating }) => rating)) : null,
      contestsAttended: contest?.attendedContestsCount ?? 0,
      globalRanking: isCount(contest?.globalRanking) && contest.globalRanking > 0 ? contest.globalRanking : null,
      topPercentage: isRating(contest?.topPercentage) && contest.topPercentage <= 100 ? contest.topPercentage : null,
    },
    contestHistory,
  };

  await writeFile(temporaryPath, JSON.stringify(updated, null, 2) + '\n');
  await rename(temporaryPath, snapshotPath);
  console.log(`Synced ${username}: ${totalSolved} solved, rating ${updated.metrics.contestRating ?? 'unrated'}.`);
} catch (error) {
  console.error('LeetCode refresh failed. Retaining the last verified data.', error.message);
  process.exitCode = 1;
}
