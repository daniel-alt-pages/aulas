import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, 'aula-genios.db');

// Initialize Database
const db = new Database(dbPath, { verbose: console.log });
db.pragma('journal_mode = WAL');

// Wrapper to maintain compatibility with existing code structure if needed, 
// but better-sqlite3 API is synchronous and easier to use directly.
// We will export the db instance directly but also keep the initDB function.

export async function initDB() {
  console.log('🏗️  Initializing 3NF Database Schema (better-sqlite3)...');

  // 1. IAM: Roles
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      permissions TEXT DEFAULT '{}'
    )
  `);

  // 2. IAM: Users
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, -- UUID
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'student',
      profile_data TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 3. Curriculum: Terms
  db.exec(`
    CREATE TABLE IF NOT EXISTS terms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      start_date DATETIME,
      end_date DATETIME
    )
  `);

  // 4. Curriculum: Courses
  db.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      term_id TEXT,
      settings TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (term_id) REFERENCES terms(id)
    )
  `);

  // 5. Curriculum: Modules
  db.exec(`
    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      sequence_order INTEGER NOT NULL,
      unlock_at DATETIME,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    )
  `);

  // 6. Content Repository
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      course_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      resource_url TEXT,
      metadata TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    )
  `);

  // Migration for existing databases
  try {
    db.exec("ALTER TABLE content_items ADD COLUMN course_id TEXT");
  } catch (e) {
    // Column likely exists
  }

  // 7. Structural Linking: Module Items
  db.exec(`
    CREATE TABLE IF NOT EXISTS module_items (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      content_item_id TEXT NOT NULL,
      sequence_order INTEGER NOT NULL,
      is_required BOOLEAN DEFAULT 1,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
      FOREIGN KEY (content_item_id) REFERENCES content_items(id) ON DELETE CASCADE
    )
  `);

  // 8. Learning Logic: Enrollments
  db.exec(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      role_id INTEGER NOT NULL,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id),
      UNIQUE(user_id, course_id)
    )
  `);

  // 9. Learning Logic: Progress
  db.exec(`
    CREATE TABLE IF NOT EXISTS progress (
      id TEXT PRIMARY KEY,
      enrollment_id TEXT NOT NULL,
      module_item_id TEXT NOT NULL,
      status TEXT DEFAULT 'LOCKED' CHECK(status IN ('LOCKED', 'STARTED', 'COMPLETED')),
      score REAL,
      completed_at DATETIME,
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (module_item_id) REFERENCES module_items(id) ON DELETE CASCADE,
      UNIQUE(enrollment_id, module_item_id)
    )
  `);

  // 10. Learning Logic: Prerequisites
  db.exec(`
    CREATE TABLE IF NOT EXISTS prerequisites (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      required_module_id TEXT NOT NULL,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
      FOREIGN KEY (required_module_id) REFERENCES modules(id) ON DELETE CASCADE
    )
  `);

  // 11. Chat & Messaging
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      course_id TEXT,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 12. Calendar Events
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      start_date DATETIME NOT NULL,
      end_date DATETIME,
      type TEXT DEFAULT 'class' CHECK(type IN ('exam', 'assignment', 'class', 'other')),
      course_id TEXT,
      created_by TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // 13. Global Settings
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 14. Forum Posts
  db.exec(`
    CREATE TABLE IF NOT EXISTS forum_posts (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      tags TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 15. Enhanced Forum Threads (Posts)
  db.exec(`
    CREATE TABLE IF NOT EXISTS forum_threads (\n      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT,
      content TEXT,
      tags TEXT,
      category TEXT DEFAULT 'general',
      is_pinned INTEGER DEFAULT 0,
      allow_replies INTEGER DEFAULT 1,
      visibility TEXT DEFAULT 'all',
      post_type TEXT DEFAULT 'text',
      images TEXT,
      video_url TEXT,
      link_url TEXT,
      poll_question TEXT,
      poll_options TEXT,
      poll_duration TEXT,
      allow_multiple_votes INTEGER DEFAULT 0,
      poll_votes TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 16. Forum Replies (Nested Comments)
  db.exec(`
    CREATE TABLE IF NOT EXISTS forum_replies (\n      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      parent_reply_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (thread_id) REFERENCES forum_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_reply_id) REFERENCES forum_replies(id) ON DELETE CASCADE
    )
  `);

  // 17. Forum Reactions
  db.exec(`
    CREATE TABLE IF NOT EXISTS forum_reactions (\n      id TEXT PRIMARY KEY,
      thread_id TEXT,
      reply_id TEXT,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (thread_id) REFERENCES forum_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (reply_id) REFERENCES forum_replies(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('✅ 3NF Database Schema Initialized Successfully (better-sqlite3)');
}

export default db;
