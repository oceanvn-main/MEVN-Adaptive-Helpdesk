// ─── Database-Agnostic Seeder ──────────────────────────────────────
// Reads DB_MODE from .env and uses the ServerFactory + Repository Pattern
// to seed EITHER MongoDB or CouchDB with the same data.
//
// Usage: node seed.js
// The entries generated depend on DOMAIN_PRESET in .env
// The database target depends on DB_MODE in .env (mongo or couch)

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const ServerFactory = require('./strategies/ServerFactory');
const domainConfig = require('./config/domain');

// Register Mongoose models (needed when DB_MODE=mongo)
require('./api/models/entryModel');
require('./api/models/userModel');

// ─── Default admin credentials ────────────────────────────────────
// Change these after first login!
const DEFAULT_ADMIN = {
    name: 'Admin',
    email: 'admin@admin.com',
    password: 'admin123',   // Will be hashed below before insertion
    role: 'admin'
};

// ─── Preset-specific sample data ───────────────────────────────────
// Each preset has its own knowledge base entries.
// If a preset is not listed here, generic entries are generated.

const PRESET_ENTRIES = {

    // ═══════════════════════════════════════════
    // HELPDESK preset — IT support knowledge base
    // ═══════════════════════════════════════════
    helpdesk: {
        IT: [
            { key: 'PWD_RESET', value: 'Please reset your password at portal.company.com/reset', priority: 'High' },
            { key: 'PWD_EXPIRED', value: 'Your password has expired. Contact IT admin to unlock your account.', priority: 'High' },
            { key: 'PWD_POLICY', value: 'Passwords must be 8+ characters with uppercase, lowercase, and a number.', priority: 'Low' },
            { key: 'VPN_SETUP', value: 'Download the VPN client from intranet.company.com/vpn and use your corporate credentials.', priority: 'Medium' },
            { key: 'VPN_DOWN', value: 'VPN service is currently experiencing issues. ETA for fix: 2 hours.', priority: 'Critical' },
            { key: 'EMAIL_CONFIG', value: 'Configure Outlook: Server=mail.company.com, Port=993, SSL=Yes.', priority: 'Medium' },
            { key: 'PRINTER_JAM', value: 'Open the front panel, remove jammed paper gently. Restart the printer.', priority: 'Low' },
            { key: 'WIFI_CONNECT', value: 'Connect to "Corp-WiFi". Password is on the board in the IT room.', priority: 'Medium' },
            { key: 'SOFTWARE_INSTALL', value: 'Submit a request at helpdesk.company.com/software with manager approval.', priority: 'Medium' },
            { key: 'LAPTOP_REPLACE', value: 'Fill out hardware replacement form. Typical processing time: 5 business days.', priority: 'Medium' },
            { key: 'ACCOUNT_LOCKED', value: 'Account locked after 5 failed attempts. Contact IT to unlock.', priority: 'High' },
            { key: 'TWO_FACTOR', value: 'Enable 2FA at security.company.com. Use Google Authenticator app.', priority: 'Medium' },
            { key: 'VIRUS_DETECTED', value: 'Do NOT open suspicious files. Run full scan. Contact IT immediately.', priority: 'Critical' },
        ],
        Billing: [
            { key: 'INVOICE_MISSING', value: 'Invoice not received. Check spam folder. Request resend at billing@company.com.', priority: 'High' },
            { key: 'INVOICE_ERROR', value: 'Invoice amount incorrect. Submit correction request with order number.', priority: 'High' },
            { key: 'PAYMENT_LATE', value: 'Payment overdue. Please process within 5 business days to avoid suspension.', priority: 'Critical' },
            { key: 'REFUND_REQUEST', value: 'Submit refund request at billing.company.com/refund. Processing: 10 business days.', priority: 'Medium' },
            { key: 'SUBSCRIPTION_CANCEL', value: 'Cancel subscription at account.company.com/billing. Effective end of billing cycle.', priority: 'Medium' },
            { key: 'CHARGE_DISPUTE', value: 'Dispute a charge by emailing disputes@company.com with transaction ID.', priority: 'High' },
            { key: 'EXPENSE_CLAIM', value: 'Submit expense claims via finance.company.com with receipts attached.', priority: 'Medium' },
        ],
        HR: [
            { key: 'LEAVE_REQUEST', value: 'Submit leave request at hr.company.com/leave. Manager approval required.', priority: 'Medium' },
            { key: 'SICK_LEAVE', value: 'Notify your manager ASAP. Submit medical certificate within 3 days.', priority: 'High' },
            { key: 'ONBOARDING', value: 'New employee onboarding: Day 1 at reception 9 AM. Bring ID and bank details.', priority: 'High' },
            { key: 'PAYSLIP_ACCESS', value: 'Access payslips at payroll.company.com. Use your employee ID to log in.', priority: 'Low' },
            { key: 'PERFORMANCE_REVIEW', value: 'Annual reviews in December. Self-assessment due by Nov 30.', priority: 'Medium' },
            { key: 'GRIEVANCE', value: 'File grievance at hr.company.com/grievance. Confidential and anonymous option available.', priority: 'Critical' },
            { key: 'WORK_FROM_HOME', value: 'WFH policy: up to 3 days/week. Require manager approval and VPN setup.', priority: 'Low' },
        ],
        General: [
            { key: 'OFFICE_HOURS', value: 'Office hours: Monday-Friday, 9 AM - 6 PM. Weekend access requires badge.', priority: 'Low' },
            { key: 'MEETING_ROOM', value: 'Book meeting rooms at rooms.company.com. Cancel if not needed.', priority: 'Low' },
            { key: 'FIRE_DRILL', value: 'Fire drill scheduled quarterly. Assembly point: parking lot B.', priority: 'High' },
            { key: 'EMERGENCY_CONTACT', value: 'Emergency: call security at ext. 911 or mobile 0400-SECURE.', priority: 'Critical' },
            { key: 'VISITOR_POLICY', value: 'Visitors must sign in at reception. Escort required in secure areas.', priority: 'Medium' },
            { key: 'LOST_FOUND', value: 'Lost items? Check with reception desk. Items kept for 30 days.', priority: 'Low' },
            { key: 'HOLIDAY_SCHEDULE', value: 'Public holidays: check hr.company.com/calendar. Office closed on bank holidays.', priority: 'Medium' },
        ]
    },

    // ═══════════════════════════════════════════
    // RETAIL preset — order & product support
    // ═══════════════════════════════════════════
    retail: {
        Electronics: [
            { key: 'WARRANTY_CHECK', value: 'Check warranty status at retailcare.com/warranty with your order number.', priority: 'Standard' },
            { key: 'DEVICE_RETURN', value: 'Electronics returns accepted within 30 days. Item must be in original packaging.', priority: 'Express' },
            { key: 'BATTERY_ISSUE', value: 'If battery swells, stop using immediately. Bring to nearest store for replacement.', priority: 'Urgent' },
            { key: 'SETUP_HELP', value: 'Free device setup available in-store. Book appointment at retailcare.com/setup.', priority: 'Standard' },
        ],
        Food: [
            { key: 'ALLERGY_INFO', value: 'Allergen information on all products. Check label or ask staff for details.', priority: 'Urgent' },
            { key: 'EXPIRED_PRODUCT', value: 'Found expired product? Bring to customer service for full refund.', priority: 'Express' },
            { key: 'ORGANIC_RANGE', value: 'Organic products in aisle 7. New items added weekly.', priority: 'Standard' },
        ],
        Clothing: [
            { key: 'SIZE_GUIDE', value: 'Size guide available at retailcare.com/sizes. In-store fitting available.', priority: 'Standard' },
            { key: 'ALTERATION', value: 'Free basic alterations for purchases over $100. Takes 3-5 business days.', priority: 'Standard' },
            { key: 'CARE_LABEL', value: 'Check garment care label before washing. Dry clean items marked accordingly.', priority: 'Standard' },
        ],
        Returns: [
            { key: 'RETURN_POLICY', value: 'Returns within 30 days with receipt. Refund to original payment method.', priority: 'Standard' },
            { key: 'EXCHANGE_PROCESS', value: 'Exchanges done in-store only. Online orders ship replacement in 5 days.', priority: 'Express' },
            { key: 'DAMAGED_ITEM', value: 'Photo required for damaged item claims. Email to returns@retailcare.com.', priority: 'Urgent' },
        ],
        Delivery: [
            { key: 'TRACKING_ORDER', value: 'Track your order at retailcare.com/track with order number.', priority: 'Standard' },
            { key: 'DELIVERY_DELAY', value: 'Delivery delayed? Check status online. Contact support after 7 business days.', priority: 'Express' },
            { key: 'FREE_SHIPPING', value: 'Free shipping on orders over $50. Express shipping $9.99.', priority: 'Standard' },
        ],
        General: [
            { key: 'STORE_HOURS', value: 'Store hours: Mon-Sat 9 AM - 9 PM, Sun 10 AM - 6 PM.', priority: 'Standard' },
            { key: 'LOYALTY_PROGRAM', value: 'Join loyalty program for 5% back on all purchases. Sign up in-store or online.', priority: 'Standard' },
            { key: 'GIFT_CARD', value: 'Gift cards available in $25, $50, $100 denominations. Never expire.', priority: 'Standard' },
        ]
    },

    // ═══════════════════════════════════════════
    // CLINIC preset — medical treatment guides
    // ═══════════════════════════════════════════
    clinic: {
        Dental: [
            { key: 'CLEANING', value: 'Routine dental cleaning recommended every 6 months. Book at clinic front desk.', priority: 'Routine' },
            { key: 'TOOTHACHE', value: 'For acute toothache, rinse with warm salt water. Book same-day appointment if severe.', priority: 'Urgent' },
            { key: 'BRACES_CONSULT', value: 'Orthodontic consultations available Tuesdays and Thursdays. Referral required.', priority: 'Routine' },
        ],
        Eye: [
            { key: 'EYE_EXAM', value: 'Annual eye exams recommended. Walk-ins accepted Mon-Wed mornings.', priority: 'Routine' },
            { key: 'CONTACT_LENS', value: 'Contact lens fitting requires prior eye exam within 12 months.', priority: 'Routine' },
            { key: 'VISION_CHANGE', value: 'Sudden vision changes require urgent assessment. Call clinic immediately.', priority: 'Emergency' },
        ],
        General: [
            { key: 'FLU_VACCINE', value: 'Annual flu vaccines available Oct-Feb. No appointment needed.', priority: 'Routine' },
            { key: 'BLOOD_TEST', value: 'Blood tests: fasting required for 8 hours. Results in 3 business days.', priority: 'Soon' },
            { key: 'PRESCRIPTION', value: 'Prescription refills: call pharmacy 48 hours in advance.', priority: 'Soon' },
        ],
        Cardiology: [
            { key: 'CHEST_PAIN', value: 'Chest pain: call emergency services immediately. Do not drive to clinic.', priority: 'Emergency' },
            { key: 'ECG_BOOKING', value: 'ECG tests available daily. No preparation needed. Results same day.', priority: 'Soon' },
            { key: 'BLOOD_PRESSURE', value: 'Free blood pressure checks at reception. No appointment needed.', priority: 'Routine' },
        ],
        Pediatrics: [
            { key: 'VACCINATION', value: 'Child vaccination schedule follows national guidelines. Bring immunisation record.', priority: 'Routine' },
            { key: 'FEVER_CHILD', value: 'High fever in children: give paracetamol per weight. Seek urgent care if above 39°C.', priority: 'Urgent' },
            { key: 'GROWTH_CHECK', value: 'Growth and development checks at 6, 12, 18, and 24 months.', priority: 'Routine' },
        ],
        Emergency: [
            { key: 'AFTER_HOURS', value: 'After-hours emergencies: call 000 or visit nearest emergency department.', priority: 'Emergency' },
            { key: 'FIRST_AID', value: 'Basic first aid station at reception. Trained nurse on duty during clinic hours.', priority: 'Urgent' },
            { key: 'AMBULANCE', value: 'Ambulance access via rear entrance. Staff: clear path immediately.', priority: 'Emergency' },
        ]
    }
};

// ─── Seed function ─────────────────────────────────────────────────
async function seed() {
    try {
        const dbMode = process.env.DB_MODE || 'mongo';
        const presetName = process.env.DOMAIN_PRESET || 'helpdesk';

        console.log(`\n[Seed] Mode: ${dbMode.toUpperCase()} | Preset: ${presetName}`);
        console.log('─'.repeat(50));

        // ─── Step 1: Create repositories using the Factory Pattern ───
        let entryRepo, userRepo;

        if (dbMode === 'couch') {
            // CouchDB mode — use CouchRepository
            const couchUrl = process.env.COUCH_URI || 'http://admin:password@localhost:5984';

            entryRepo = ServerFactory.createRepository('couch', {
                url: couchUrl, dbName: 'helpdesk_entries'
            });
            userRepo = ServerFactory.createRepository('couch', {
                url: couchUrl, dbName: 'helpdesk_users'
            });

            // CouchRepository requires init() to create databases
            await entryRepo.init();
            await userRepo.init();
            console.log('[CouchDB] Connected and databases initialized');

        } else {
            // MongoDB mode — use MongoRepository via Mongoose
            await mongoose.connect(process.env.MONGO_URI);
            console.log('[MongoDB] Connected');

            const Entry = mongoose.model('HelpdeskEntry');
            const User = mongoose.model('User');

            entryRepo = ServerFactory.createRepository('mongo', { Model: Entry });
            userRepo = ServerFactory.createRepository('mongo', { Model: User });
        }

        // ─── Step 2: Clear existing entries ──────────────────────────
        // Both repositories support findAll() and deleteById()
        const existingEntries = await entryRepo.findAll();
        let deletedCount = 0;
        for (const entry of existingEntries) {
            const id = entry._id || entry.id;
            if (id) {
                await entryRepo.deleteById(id);
                deletedCount++;
            }
        }
        console.log(`Cleared ${deletedCount} existing entries`);

        // ─── Step 3: Insert seed data ────────────────────────────────
        // Uses the abstract create() method — works for both Mongo and Couch
        const presetData = PRESET_ENTRIES[presetName];
        const allEntries = [];

        if (presetData) {
            // Use preset-specific sample data
            for (const [category, entries] of Object.entries(presetData)) {
                for (const entry of entries) {
                    allEntries.push({ ...entry, category });
                }
            }
        } else {
            // Generic fallback: generate placeholder entries for each config category
            for (const category of domainConfig.categories) {
                for (let i = 1; i <= 5; i++) {
                    allEntries.push({
                        key: `${category.toUpperCase().replace(/\s+/g, '_')}_${i}`,
                        value: `Sample ${category} entry #${i}. Replace with real data.`,
                        category,
                        priority: domainConfig.priorities[i % domainConfig.priorities.length]
                    });
                }
            }
        }

        // Insert one-by-one using the abstract create() method
        // (CouchDB doesn't have insertMany — this works for both)
        for (const entry of allEntries) {
            await entryRepo.create(entry);
        }
        console.log(`Inserted ${allEntries.length} entries`);

        // Dynamic breakdown — works for any number of categories
        console.log('\nBreakdown:');
        for (const category of domainConfig.categories) {
            const count = allEntries.filter(e => e.category === category).length;
            const padded = (category + ':').padEnd(15);
            console.log(`  ${padded}${count}`);
        }

        // ─── Step 4: Seed admin user ─────────────────────────────────
        const existingAdmin = await userRepo.findOne({ email: DEFAULT_ADMIN.email });

        if (existingAdmin) {
            console.log(`\nAdmin already exists: ${existingAdmin.email} (skipped)`);
        } else {
            // For CouchDB: hash manually (no Mongoose pre-save hook)
            // For MongoDB: pass plain password — Mongoose pre('save') hashes it
            if (dbMode === 'couch') {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, salt);
                await userRepo.create({ ...DEFAULT_ADMIN, password: hashedPassword });
            } else {
                await userRepo.create(DEFAULT_ADMIN);  // Mongoose handles hashing
            }

            console.log(`\nAdmin created!`);
            console.log(`  Email:    ${DEFAULT_ADMIN.email}`);
            console.log(`  Password: ${DEFAULT_ADMIN.password}`);
            console.log(`  Role:     ${DEFAULT_ADMIN.role}`);
            console.log(`  ⚠️  Change password after first login!`);
        }

        // ─── Cleanup ─────────────────────────────────────────────────
        if (dbMode !== 'couch') {
            await mongoose.disconnect();
        }

        console.log(`\nDone! Database seeded with "${presetName}" preset on ${dbMode.toUpperCase()}.`);
    } catch (err) {
        console.error('Seed failed:', err);
        process.exit(1);
    }
}

seed();
