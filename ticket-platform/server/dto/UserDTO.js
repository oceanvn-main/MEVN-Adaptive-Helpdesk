/**
 * UserDTO — Data Transfer Object for Users.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * IMPORTANT: Password is NEVER included — this DTO acts as a security boundary.
 * 
 * Source fields come from: server/api/models/userModel.js
 */
class UserDTO {
    constructor(doc) {
        this.id        = doc._id;            // Mongoose auto-added ObjectId → renamed to 'id'
        this.name      = doc.name;           // userModel.js line 8
        this.email     = doc.email;          // userModel.js line 12
        this.role      = doc.role;           // userModel.js line 23 (admin | agent | viewer)
        this.avatar    = doc.avatar || '';   // userModel.js line 28
        this.createdAt = doc.createdAt;      // timestamps: true
        // password is intentionally EXCLUDED — never sent to client
    }

    /** Create a UserDTO with an auth token attached (for login/register responses). */
    static withToken(doc, token) {
        const dto = new UserDTO(doc);
        dto.token = token;                   // JWT token — only for auth responses
        return dto;
    }

    static fromDoc(doc) {
        return doc ? new UserDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new UserDTO(d));
    }
}

module.exports = UserDTO;
