import { Incident } from '../models/Incident.js';

const statuses = ['Open', 'Investigating', 'Resolved'];
const severities = ['Low', 'Medium', 'High', 'Critical'];

export async function getDashboardStats() {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
        recent: [
          { $sort: { updatedAt: -1 } },
          { $limit: 5 },
          { $project: { title: 1, service: 1, severity: 1, status: 1, assignee: 1, createdAt: 1, updatedAt: 1 } },
        ],
      },
    },
  ]);

  const counts = (entries, keys) => Object.fromEntries(keys.map((key) => [
    key,
    entries.find((entry) => entry._id === key)?.count ?? 0,
  ]));

  return {
    total: result?.total[0]?.count ?? 0,
    byStatus: counts(result?.byStatus ?? [], statuses),
    bySeverity: counts(result?.bySeverity ?? [], severities),
    recent: result?.recent ?? [],
  };
}
