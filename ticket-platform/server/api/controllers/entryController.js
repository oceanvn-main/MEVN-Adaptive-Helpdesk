const Fuse = require('fuse.js');
const EntryDTO = require('../../dto/EntryDTO');

// Controller factory — receives a repository, returns controller functions
// This way the controller doesn't know if it's using MongoDB or Memory
module.exports = function createEntryController(entryRepo) {

    // List all entries with pagination + filtering
    const list_all_entries = async (request, response) => {
        try {
            const {
                page = 1,
                limit = 10,
                category,
                priority,
                sort = 'createdAt',
                order = 'desc'
            } = request.query;

            // Build filter object
            const filter = {};
            if (category) filter.category = category;
            if (priority) filter.priority = priority;

            // Build sort object
            const sortObj = {};
            sortObj[sort] = order === 'asc' ? 1 : -1;

            // Count total matching documents
            const total = await entryRepo.count(filter);

            // Fetch paginated results via repository
            const entries = await entryRepo.find(filter, {
                sort: sortObj,
                skip: (page - 1) * limit,
                limit: parseInt(limit)
            });

            response.json({
                data: EntryDTO.fromArray(entries),
                page: parseInt(page),
                totalPages: Math.ceil(total / limit),
                total
            });
        } catch (err) {
            response.send(err);
        }
    };

    // Fuzzy search with Fuse.js
    const search_entries = async (request, response) => {
        try {
            const { q } = request.query;
            if (!q) {
                return response.json({ data: [] });
            }

            // Load all entries for Fuse index via repository
            const entries = await entryRepo.findAll();

            // Configure Fuse.js
            const fuse = new Fuse(entries, {
                keys: ['key', 'value', 'category'],
                threshold: 0.4,
                includeScore: true,
                minMatchCharLength: 2
            });

            const results = fuse.search(q);

            response.json({
                data: results.map(r => ({
                    ...EntryDTO.fromDoc(r.item.toObject ? r.item.toObject() : r.item),
                    _score: r.score
                })),
                query: q,
                total: results.length
            });
        } catch (err) {
            response.send(err);
        }
    };

    // Create a new entry
    const create_an_entry = async (request, response) => {
        try {
            const newEntry = await entryRepo.create(request.body); // Save to mongo, return raw mongo doc
            const dto = EntryDTO.fromDoc(newEntry);
            // Broadcast to all connected clients
            if (request.io) request.io.emit('entry:changed', { action: 'created', entry: dto });
            response.json(dto);
        } catch (err) {
            response.send(err);
        }
    };

    // Read a single entry by ID
    const read_an_entry = async (request, response) => {
        try {
            const entry = await entryRepo.findById(request.params.entryId);
            response.json(EntryDTO.fromDoc(entry));
        } catch (err) {
            response.send(err);
        }
    };

    // Update an entry
    const update_an_entry = async (request, response) => {
        try {
            const entry = await entryRepo.updateById(
                request.params.entryId,
                request.body
            );
            const dto = EntryDTO.fromDoc(entry);
            // Broadcast update to all connected clients
            if (request.io) request.io.emit('entry:changed', { action: 'updated', entry: dto });
            response.json(dto);
        } catch (err) {
            response.send(err);
        }
    };

    // Delete an entry
    const delete_an_entry = async (request, response) => {
        try {
            await entryRepo.deleteById(request.params.entryId);
            // Broadcast deletion to all connected clients
            if (request.io) request.io.emit('entry:changed', { action: 'deleted', entryId: request.params.entryId });
            response.json({
                message: 'Entry successfully deleted',
                id: request.params.entryId
            });
        } catch (err) {
            response.send(err);
        }
    };

    // Get analytics stats for dashboard
    const get_stats = async (request, response) => {
        try {
            const total = await entryRepo.count({});
            const byCategory = await entryRepo.countByField('category');
            const byPriority = await entryRepo.countByField('priority');
            const recent = await entryRepo.find({}, {
                sort: { createdAt: -1 },
                limit: 10
            });

            response.json({ total, byCategory, byPriority, recent: EntryDTO.fromArray(recent) });
        } catch (err) {
            response.send(err);
        }
    };

    return {
        list_all_entries,
        search_entries,
        create_an_entry,
        read_an_entry,
        update_an_entry,
        delete_an_entry,
        get_stats
    };
};
