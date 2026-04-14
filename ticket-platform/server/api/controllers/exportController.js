// Export Controller — CSV and JSON download for tickets
// GET /api/export/tickets?format=csv → CSV file
// GET /api/export/tickets?format=json → JSON file

module.exports = function createExportController(ticketRepo) {

    const export_tickets = async (req, res) => {
        try {
            const format = req.query.format || 'json';

            // Get all tickets (no pagination for export)
            const tickets = await ticketRepo.find({}, {
                sort: { createdAt: -1 },
                limit: 1000
            });

            if (format === 'csv') {
                // Build CSV string
                const headers = ['Ticket_ID', 'Title', 'Description', 'Category', 'Priority', 'Status', 'Tags', 'Created'];
                const rows = tickets.map(t => [
                    t._id,
                    `"${(t.title || '').replace(/"/g, '""')}"`,       // Escape quotes
                    `"${(t.description || '').replace(/"/g, '""')}"`,
                    t.category,
                    t.priority,
                    t.status,
                    `"${(t.tags || []).join(', ')}"`,
                    t.createdAt
                ].join(','));

                // UTF-8 BOM + CSV content (BOM prevents Excel SYLK misdetection)
                const bom = '\uFEFF'; // an invisible at position 0
                const csv = bom + [headers.join(','), ...rows].join('\n');

                res.setHeader('Content-Type', 'text/csv; charset=utf-8');
                res.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"'); //attachment tell browser to download instead displaying
                res.send(csv);
            } else {
                // JSON export
                res.setHeader('Content-Type', 'application/json');
                res.setHeader('Content-Disposition', 'attachment; filename="tickets.json"');
                res.json(tickets);
            }
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return { export_tickets };
};
