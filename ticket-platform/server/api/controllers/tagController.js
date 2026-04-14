// Tag Controller Factory — receives tagRepo
// Provides CRUD + autocomplete search for the tag system
const TagDTO = require('../../dto/TagDTO');

module.exports = function createTagController(tagRepo) {

    // ─── List all tags (sorted by usage count, most popular first) ───
    // GET /api/tags
    const list_tags = async (req, res) => {
        try {
            const tags = await tagRepo.find(
                {},
                { sort: { usageCount: -1 } }  // most used first
            );
            res.json(TagDTO.fromArray(tags));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Search/autocomplete tags ───
    // GET /api/tags/search?q=vpn
    const search_tags = async (req, res) => {
        try {
            const { q } = req.query;
            if (!q || q.trim().length === 0) {
                return res.json([]);
            }

            // Find tags whose name contains the query (case-insensitive)
            const searchTerm = q.trim().toUpperCase();
            const allTags = await tagRepo.find(
                {}, // get all
                { sort: { usageCount: -1 } } //Sort by popular first
            );

            // Filter by name containing the search term
            const filtered = allTags.filter(tag => {
                const name = (tag.name || '').toUpperCase();
                return name.includes(searchTerm);
            });

            res.json(TagDTO.fromArray(filtered.slice(0, 10)));  // max 10 results for autocomplete
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Create a new tag ───
    // POST /api/tags (agent/admin only — enforced in route)
    const create_tag = async (req, res) => {
        try {
            const { name, category } = req.body; // Object destructuring. Shortcut for pulling values out of an object

            if (!name || !name.trim()) {
                return res.status(400).json({ message: 'Tag name is required' });
            }

            const tagName = name.trim().toUpperCase();

            // Check if tag already exists (targeted query, not find-all)
            const matches = await tagRepo.find({ name: tagName });
            if (matches.length > 0) {
                return res.json(TagDTO.fromDoc(matches[0]));  // return existing tag instead of error
            }

            const tag = await tagRepo.create({
                name: tagName,
                category: category || 'General',
                usageCount: 0,
                createdBy: req.user._id
            });

            res.status(201).json(TagDTO.fromDoc(tag));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Delete a tag (admin only — enforced in route) ───
    // DELETE /api/tags/:tagId
    const delete_tag = async (req, res) => {
        try {
            const tag = await tagRepo.findById(req.params.tagId);
            if (!tag) {
                return res.status(404).json({ message: 'Tag not found' });
            }

            await tagRepo.deleteById(req.params.tagId);
            res.json({ message: 'Tag deleted' });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return {
        list_tags,
        search_tags,
        create_tag,
        delete_tag
    };
};
