import express from 'express';
import cors from 'cors';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile, writeFile } from 'fs/promises';
import { randomUUID } from 'crypto';
import driveService from './googleDriveService.js';
import { initializeDrive, registerDriveRoutes } from './driveRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = 'aula-genios-secret-key-2025';

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(join(__dirname, '..', 'uploads')));

// Configure multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, join(__dirname, '..', 'uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({ storage });

// Auth middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access token required' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        // Sync user to SQLite asynchronously
        syncUserToSQLite(user);
        next();
    });
};

// ============================================
// CREDENTIALS JSON HELPERS
// ============================================

const CREDENTIALS_FILE = join(__dirname, '..', 'credenciales.json');
const COURSES_FILE = join(__dirname, '..', 'cursos.json');

async function readCourses() {
    try {
        const data = await readFile(COURSES_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        const initialData = { cursos: [] };
        await writeCourses(initialData);
        return initialData;
    }
}

async function writeCourses(data) {
    await writeFile(COURSES_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

async function readCredentials() {
    try {
        const data = await readFile(CREDENTIALS_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading credentials:', error);
        const defaultData = {
            plataforma: "Aula Genios - Seamos Genios Colombia",
            version: "2.0.0",
            fecha_actualizacion: new Date().toISOString().split('T')[0],
            usuarios: [
                {
                    id: "admin001",
                    nombre: "Administrador Principal",
                    email: "admin@aula.com",
                    password: "admin2025",
                    rol: "admin",
                    avatar: "👨‍💼",
                    activo: true,
                    fecha_creacion: new Date().toISOString().split('T')[0]
                }
            ]
        };
        await writeFile(CREDENTIALS_FILE, JSON.stringify(defaultData, null, 2));
        return defaultData;
    }
}

async function writeCredentials(data) {
    try {
        data.fecha_actualizacion = new Date().toISOString().split('T')[0];
        await writeFile(CREDENTIALS_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing credentials:', error);
        return false;
    }
}

// ============================================
// AUTH ROUTES
// ============================================

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const credentials = await readCredentials();
        const user = credentials.usuarios.find(u => u.email === email);

        if (!user) return res.status(401).json({ error: 'Credenciales incorrectas' });
        if (!user.activo) return res.status(401).json({ error: 'Usuario inactivo' });
        if (password !== user.password) return res.status(401).json({ error: 'Credenciales incorrectas' });

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.rol },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.nombre,
                role: user.rol,
                avatar: user.avatar || (user.rol === 'admin' ? '👨‍💼' : user.rol === 'teacher' ? '👨‍🏫' : '👨‍🎓')
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Error del servidor' });
    }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const credentials = await readCredentials();
        const user = credentials.usuarios.find(u => u.id === req.user.id);

        if (!user) return res.status(404).json({ error: 'User not found' });

        res.json({
            id: user.id,
            email: user.email,
            name: user.nombre,
            role: user.rol,
            avatar: user.avatar
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// STUBS
app.get('/api/events', (req, res) => res.json({ success: true, events: [] }));
app.get('/api/chat/:classId?', (req, res) => res.json({ success: true, messages: [] }));
app.get('/api/settings', (req, res) => res.json({ success: true, settings: {} }));

// ============================================
// COURSES / CLASSES ROUTES (JSON)
// ============================================

app.get('/api/classes', authenticateToken, async (req, res) => {
    try {
        const data = await readCourses();
        let courses = data.cursos;

        if (req.user.role === 'teacher') {
            courses = courses.filter(c => c.profesorId === req.user.id);
        } else if (req.user.role === 'student') {
            courses = courses.filter(c => c.estudiantes && c.estudiantes.includes(req.user.id));
        }

        res.json({ success: true, classes: courses });
    } catch (error) {
        console.error('Get classes error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/classes', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
        return res.status(403).json({ error: 'Admin or teacher access required' });
    }

    try {
        const { name, title, section, code, color, icon, description, teacherId, teacherName } = req.body;
        const data = await readCourses();

        let assignedTeacherId = req.user.id;
        let assignedTeacherName = req.user.name || req.user.nombre;

        if (req.user.role === 'admin') {
            if (teacherId) {
                assignedTeacherId = teacherId;
                assignedTeacherName = teacherName || 'Profesor Asignado';
            } else {
                assignedTeacherId = 'admin';
                assignedTeacherName = 'Administrador';
            }
        }

        const newCourse = {
            id: randomUUID(),
            nombre: name || title || 'Nueva Clase',
            code: code || '',
            seccion: section || 'Sección A',
            profesorId: assignedTeacherId,
            profesorNombre: assignedTeacherName,
            color: color || 'bg-gradient-to-br from-blue-500 to-indigo-600',
            icono: icon || '📚',
            descripcion: description || '',
            estudiantes: [],
            modulos: [],
            fecha_creacion: new Date().toISOString()
        };

        data.cursos.push(newCourse);
        await writeCourses(data);

        res.json({ success: true, class: newCourse, course: newCourse });
    } catch (error) {
        console.error('Create class error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/classes/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { id } = req.params;
        const updates = req.body;
        const data = await readCourses();
        const index = data.cursos.findIndex(c => c.id === id);

        if (index === -1) return res.status(404).json({ error: 'Class not found' });

        // Check ownership if teacher
        if (req.user.role === 'teacher' && data.cursos[index].profesorId !== req.user.id) {
            return res.status(403).json({ error: 'Not your class' });
        }

        data.cursos[index] = { ...data.cursos[index], ...updates };
        await writeCourses(data);

        res.json({ success: true, class: data.cursos[index] });
    } catch (error) {
        console.error('Update class error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/classes/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { id } = req.params;
        const data = await readCourses();
        const index = data.cursos.findIndex(c => c.id === id);

        if (index === -1) return res.status(404).json({ error: 'Class not found' });

        // Check ownership if teacher
        if (req.user.role === 'teacher' && data.cursos[index].profesorId !== req.user.id) {
            return res.status(403).json({ error: 'Not your class' });
        }

        data.cursos.splice(index, 1);
        await writeCourses(data);

        res.json({ success: true, message: 'Class deleted' });
    } catch (error) {
        console.error('Delete class error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/courses', authenticateToken, async (req, res) => {
    try {
        const data = await readCourses();
        res.json(data.cursos);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/courses', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

    try {
        const { code, title, color, icon } = req.body;
        const data = await readCourses();

        const newCourse = {
            id: randomUUID(),
            nombre: title,
            code: code,
            seccion: 'General',
            profesorId: 'admin',
            profesorNombre: 'Administrador',
            color: color || 'blue',
            icono: icon || '📚',
            descripcion: '',
            estudiantes: [],
            modulos: [],
            fecha_creacion: new Date().toISOString()
        };

        data.cursos.push(newCourse);
        await writeCourses(data);

        res.json({ success: true, course: newCourse });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/classes/:classId/enroll', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { classId } = req.params;
        const { userId, studentId, role } = req.body;

        const targetId = userId || studentId;
        if (!targetId) return res.status(400).json({ error: 'User ID required' });

        const data = await readCourses();
        const courseIndex = data.cursos.findIndex(c => c.id === classId);

        if (courseIndex === -1) return res.status(404).json({ error: 'Class not found' });

        if (role === 'teacher') {
            const credentials = await readCredentials();
            const teacher = credentials.usuarios.find(u => u.id === targetId);

            data.cursos[courseIndex].profesorId = targetId;
            if (teacher) {
                data.cursos[courseIndex].profesorNombre = teacher.nombre;
            }
            await writeCourses(data);
            return res.json({ success: true, message: 'Teacher assigned' });
        }

        if (!data.cursos[courseIndex].estudiantes) {
            data.cursos[courseIndex].estudiantes = [];
        }

        if (!data.cursos[courseIndex].estudiantes.includes(targetId)) {
            data.cursos[courseIndex].estudiantes.push(targetId);
            await writeCourses(data);
        }

        res.json({ success: true, message: 'Student enrolled' });
    } catch (error) {
        console.error('Enrollment error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// CREDENTIALS MANAGEMENT ROUTES
// ============================================

app.get('/api/credentials', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    try {
        const credentials = await readCredentials();
        res.json({
            success: true,
            usuarios: credentials.usuarios,
            metadata: {
                plataforma: credentials.plataforma,
                version: credentials.version,
                fecha_actualizacion: credentials.fecha_actualizacion,
                total_usuarios: credentials.usuarios.length
            }
        });
    } catch (error) {
        console.error('Get credentials error:', error);
        res.status(500).json({ error: 'Error al obtener credenciales' });
    }
});

app.post('/api/credentials', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    const { nombre, email, password, rol, avatar } = req.body;

    if (!nombre || !email || !password || !rol) {
        return res.status(400).json({ error: 'Faltan campos requeridos: nombre, email, password, rol' });
    }

    if (!['admin', 'teacher', 'student'].includes(rol)) {
        return res.status(400).json({ error: 'Rol inválido. Use: admin, teacher o student' });
    }

    try {
        const credentials = await readCredentials();

        if (credentials.usuarios.find(u => u.email === email)) {
            return res.status(400).json({ error: 'El email ya está registrado' });
        }

        const newUser = {
            id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            nombre,
            email,
            password,
            rol,
            avatar: avatar || (rol === 'admin' ? '👨‍💼' : rol === 'teacher' ? '👨‍🏫' : '👨‍🎓'),
            activo: true,
            fecha_creacion: new Date().toISOString().split('T')[0]
        };

        credentials.usuarios.push(newUser);
        await writeCredentials(credentials);

        res.json({
            success: true,
            usuario: { ...newUser, password: undefined },
            message: 'Usuario creado exitosamente'
        });
    } catch (error) {
        console.error('Create credential error:', error);
        res.status(500).json({ error: 'Error al crear usuario' });
    }
});

app.put('/api/credentials/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    const { id } = req.params;
    const { nombre, email, password, rol, avatar, activo } = req.body;

    try {
        const credentials = await readCredentials();
        const userIndex = credentials.usuarios.findIndex(u => u.id === id);

        if (userIndex === -1) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        if (email && email !== credentials.usuarios[userIndex].email) {
            if (credentials.usuarios.find(u => u.email === email && u.id !== id)) {
                return res.status(400).json({ error: 'El email ya está registrado' });
            }
        }

        if (nombre) credentials.usuarios[userIndex].nombre = nombre;
        if (email) credentials.usuarios[userIndex].email = email;
        if (password) credentials.usuarios[userIndex].password = password;
        if (rol && ['admin', 'teacher', 'student'].includes(rol)) {
            credentials.usuarios[userIndex].rol = rol;
        }
        if (avatar) credentials.usuarios[userIndex].avatar = avatar;
        if (typeof activo === 'boolean') credentials.usuarios[userIndex].activo = activo;

        await writeCredentials(credentials);

        res.json({
            success: true,
            usuario: { ...credentials.usuarios[userIndex], password: undefined },
            message: 'Usuario actualizado exitosamente'
        });
    } catch (error) {
        console.error('Update credential error:', error);
        res.status(500).json({ error: 'Error al actualizar usuario' });
    }
});

app.delete('/api/credentials/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    const { id } = req.params;

    try {
        const credentials = await readCredentials();
        const userIndex = credentials.usuarios.findIndex(u => u.id === id);

        if (userIndex === -1) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const user = credentials.usuarios[userIndex];
        if (user.rol === 'admin') {
            const adminCount = credentials.usuarios.filter(u => u.rol === 'admin').length;
            if (adminCount <= 1) {
                return res.status(400).json({ error: 'No se puede eliminar el último administrador' });
            }
        }

        credentials.usuarios.splice(userIndex, 1);
        await writeCredentials(credentials);

        res.json({
            success: true,
            message: 'Usuario eliminado exitosamente'
        });
    } catch (error) {
        console.error('Delete credential error:', error);
        res.status(500).json({ error: 'Error al eliminar usuario' });
    }
});

app.get('/api/credentials/export/csv', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    try {
        const credentials = await readCredentials();

        let csv = 'ID,Nombre,Email,Password,Rol,Avatar,Activo,Fecha Creación\n';
        credentials.usuarios.forEach(user => {
            csv += `${user.id},"${user.nombre}",${user.email},${user.password},${user.rol},${user.avatar || ''},${user.activo},${user.fecha_creacion}\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=credenciales_${new Date().toISOString().split('T')[0]}.csv`);
        res.send(csv);
    } catch (error) {
        console.error('Export credentials error:', error);
        res.status(500).json({ error: 'Error al exportar credenciales' });
    }
});

app.get('/api/users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') return res.status(403).json({ error: 'Admin or teacher access required' });

    try {
        const credentials = await readCredentials();
        const users = credentials.usuarios.map(u => ({
            id: u.id,
            name: u.nombre,
            email: u.email,
            role: u.rol,
            avatar: u.avatar,
            active: u.activo
        }));
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Helper to sync user to SQLite (to satisfy FK constraints)
async function syncUserToSQLite(user) {
    try {
        const db = await import('./db.js').then(m => m.default);
        // Check if user exists
        const existing = await db.prepare('SELECT id FROM users WHERE id = ?').get(user.id);
        if (!existing) {
            await db.prepare(`
                INSERT INTO users (id, email, password_hash, name, role, profile_data)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                user.id,
                user.email,
                'placeholder_hash',
                user.name || user.nombre || 'User',
                user.role || user.rol || 'student',
                JSON.stringify({ avatar: user.avatar })
            );
        }
    } catch (error) {
        console.error('Error syncing user to SQLite:', error);
    }
}

app.post('/api/users', authenticateToken, async (req, res) => {
    // Alias to credentials creation
    // ... (reuse logic)
    // For simplicity, we just call the credentials endpoint logic here or redirect
    // But since we are rewriting the file, let's just add a simple handler that calls the same logic
    // Or better, let the frontend use /api/credentials for user management as it seems to be doing in AdminPanel
    // But AdminPanel calls api.users.create which calls /users

    // So we need /api/users endpoints too
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

    // Reuse credentials logic
    const { name, email, password, role } = req.body;
    // ... implementation similar to credentials
    // To save space, let's assume AdminPanel uses /api/credentials if we updated api.js, but we didn't update api.users to point to credentials.
    // So we need to implement /api/users here.

    try {
        const credentials = await readCredentials();
        if (credentials.usuarios.find(u => u.email === email)) return res.status(400).json({ error: 'Email exists' });

        const newUser = {
            id: `user_${Date.now()}`,
            nombre: name,
            email,
            password,
            rol: role || 'student',
            avatar: '👤',
            activo: true,
            fecha_creacion: new Date().toISOString()
        };

        credentials.usuarios.push(newUser);
        await writeCredentials(credentials);
        res.json({ success: true, user: newUser });
    } catch (e) {
        res.status(500).json({ error: 'Error' });
    }
});

app.delete('/api/users/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const { id } = req.params;
    try {
        const credentials = await readCredentials();
        const idx = credentials.usuarios.findIndex(u => u.id === id);
        if (idx !== -1) {
            credentials.usuarios.splice(idx, 1);
            await writeCredentials(credentials);
        }
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Error' });
    }
});

// ============================================
// MODULES ROUTES
// ============================================

app.get('/api/courses/:courseId/modules', authenticateToken, (req, res) => {
    try {
        const { courseId } = req.params;

        // Get modules
        const modules = db.prepare('SELECT * FROM modules WHERE course_id = ? ORDER BY sequence_order').all(courseId);

        // Get items for each module
        for (const module of modules) {
            const items = db.prepare(`
                SELECT mi.*, ci.type, ci.title, ci.resource_url, ci.metadata
                FROM module_items mi
                JOIN content_items ci ON mi.content_item_id = ci.id
                WHERE mi.module_id = ?
                ORDER BY mi.sequence_order
            `).all(module.id);
            module.items = items;
        }

        res.json({ success: true, modules });
    } catch (error) {
        console.error('Get modules error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/courses/:courseId/modules', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { courseId } = req.params;
        const { title } = req.body;

        const id = randomUUID();
        // Get max sequence
        const last = db.prepare('SELECT MAX(sequence_order) as max FROM modules WHERE course_id = ?').get(courseId);
        const sequence_order = (last?.max || 0) + 1;

        db.prepare('INSERT INTO modules (id, course_id, title, sequence_order) VALUES (?, ?, ?, ?)').run(id, courseId, title, sequence_order);

        res.json({ success: true, module: { id, course_id: courseId, title, sequence_order, items: [] } });
    } catch (error) {
        console.error('Create module error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/modules/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { id } = req.params;
        const { title } = req.body;

        db.prepare('UPDATE modules SET title = ? WHERE id = ?').run(title, id);
        res.json({ success: true, message: 'Module updated' });
    } catch (error) {
        console.error('Update module error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/modules/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { id } = req.params;
        db.prepare('DELETE FROM modules WHERE id = ?').run(id);
        res.json({ success: true, message: 'Module deleted' });
    } catch (error) {
        console.error('Delete module error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// POSTS / ANNOUNCEMENTS ROUTES
// ============================================

app.get('/api/courses/:courseId/posts', authenticateToken, (req, res) => {
    try {
        const { courseId } = req.params;

        const posts = db.prepare(`
            SELECT m.*, u.name as author_name, u.profile_data
            FROM messages m
            JOIN users u ON m.user_id = u.id
            WHERE m.course_id = ?
            ORDER BY m.created_at DESC
        `).all(courseId).map(post => ({
            ...post,
            author_avatar: JSON.parse(post.profile_data || '{}').avatar
        }));

        res.json({ success: true, posts });
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/courses/:courseId/posts', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { courseId } = req.params;
        const { content } = req.body;

        const id = randomUUID();
        db.prepare('INSERT INTO messages (id, course_id, user_id, content) VALUES (?, ?, ?, ?)').run(id, courseId, req.user.id, content);

        const newPost = {
            id,
            course_id: courseId,
            user_id: req.user.id,
            content,
            created_at: new Date().toISOString(),
            author_name: req.user.name,
            author_avatar: req.user.avatar
        };

        res.json({ success: true, post: newPost });
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/courses/:courseId/ranking', authenticateToken, (req, res) => {
    try {
        const { courseId } = req.params;
        // Get students in the course
        // For now, we'll just return all students with random scores since we don't have a grades table yet
        // In a real app, we would join with grades/submissions

        // We need to read courses.json to get the students list
        // But since we are using SQLite for some things and JSON for others, it's a bit mixed.
        // Let's rely on the 'users' table in SQLite if possible, or just read all users and filter.

        // Actually, let's just get all users and assign random scores for demo purposes
        // or better, if we have the course in courses.json, we can get the student IDs.

        // Let's use the SQLite users table
        const users = db.prepare('SELECT id, name, email, profile_data FROM users WHERE role = ?').all('student');

        // Mock scores
        const ranking = users.map(u => ({
            ...u,
            avatar: JSON.parse(u.profile_data || '{}').avatar,
            total_score: Math.floor(Math.random() * 1000)
        })).sort((a, b) => b.total_score - a.total_score);

        res.json({ success: true, ranking });
    } catch (error) {
        console.error('Get ranking error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/courses/:courseId/quizzes', authenticateToken, (req, res) => {
    try {
        const { courseId } = req.params;
        const { title, moduleId, questions } = req.body;

        const contentId = randomUUID();
        // Insert into content_items
        db.prepare(`
            INSERT INTO content_items (id, type, title, metadata)
            VALUES (?, 'QUIZ', ?, ?)
        `).run(contentId, title, JSON.stringify({ questions }));

        // Link to module
        if (moduleId) {
            const lastItem = db.prepare('SELECT MAX(sequence_order) as max FROM module_items WHERE module_id = ?').get(moduleId);
            const sequence_order = (lastItem?.max || 0) + 1;

            db.prepare(`
                INSERT INTO module_items (id, module_id, content_item_id, sequence_order)
                VALUES (?, ?, ?, ?)
            `).run(randomUUID(), moduleId, contentId, sequence_order);
        }

        res.json({ success: true, message: 'Quiz created' });
    } catch (error) {
        console.error('Create quiz error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/quiz/:quizId/submit', authenticateToken, (req, res) => {
    // Just log it for now or save to a submissions table if we had one
    res.json({ success: true, message: 'Submission received' });
});

// ============================================
// FORUM ROUTES
// ============================================

app.get('/api/forum/:classId', authenticateToken, (req, res) => {
    try {
        const { classId } = req.params;

        const threads = db.prepare(`
            SELECT p.*, u.name as author_name,
            (SELECT COUNT(*) FROM forum_replies r WHERE r.post_id = p.id) as reply_count
            FROM forum_posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.course_id = ?
            ORDER BY p.created_at DESC
        `).all(classId);

        res.json({ success: true, threads });
    } catch (error) {
        console.error('Get forum threads error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/forum/:classId', authenticateToken, (req, res) => {
    try {
        const { classId } = req.params;
        const { title, content, tags } = req.body;

        const id = randomUUID();
        db.prepare(`
            INSERT INTO forum_posts (id, course_id, user_id, title, content, tags)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, classId, req.user.id, title, content, JSON.stringify(tags || []));

        res.json({ success: true, message: 'Thread created' });
    } catch (error) {
        console.error('Create thread error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/forum/thread/:threadId', authenticateToken, (req, res) => {
    try {
        const { threadId } = req.params;

        const replies = db.prepare(`
            SELECT r.*, u.name as author_name
            FROM forum_replies r
            JOIN users u ON r.user_id = u.id
            WHERE r.post_id = ?
            ORDER BY r.created_at ASC
        `).all(threadId);

        res.json({ success: true, replies });
    } catch (error) {
        console.error('Get replies error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/forum/thread/:threadId', authenticateToken, (req, res) => {
    try {
        const { threadId } = req.params;
        const { content } = req.body;

        const id = randomUUID();
        db.prepare(`
            INSERT INTO forum_replies (id, post_id, user_id, content)
            VALUES (?, ?, ?, ?)
        `).run(id, threadId, req.user.id, content);

        res.json({ success: true, message: 'Reply created' });
    } catch (error) {
        console.error('Create reply error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ============================================
// UPLOAD & MATERIALS ROUTES
// ============================================

app.post('/api/upload', authenticateToken, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, url: fileUrl, filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype });
});

app.get('/api/courses/:courseId/materials', authenticateToken, (req, res) => {
    try {
        const { courseId } = req.params;
        const materials = db.prepare('SELECT * FROM content_items WHERE course_id = ? ORDER BY created_at DESC').all(courseId);

        // Parse metadata if string
        const parsedMaterials = materials.map(m => ({
            ...m,
            metadata: typeof m.metadata === 'string' ? JSON.parse(m.metadata || '{}') : m.metadata
        }));

        res.json({ success: true, materials: parsedMaterials });
    } catch (error) {
        console.error('Get materials error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/courses/:courseId/materials', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { courseId } = req.params;
        const { title, type, url, description, metadata } = req.body;

        const id = randomUUID();
        db.prepare(`
            INSERT INTO content_items (id, course_id, type, title, resource_url, metadata)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, courseId, type, title, url, JSON.stringify({ ...metadata, description }));

        res.json({ success: true, material: { id, course_id: courseId, type, title, resource_url: url, metadata } });
    } catch (error) {
        console.error('Create material error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/api/materials/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }

    try {
        const { id } = req.params;

        // Optional: Delete file from filesystem if it's a local upload
        // const item = db.prepare('SELECT resource_url FROM content_items WHERE id = ?').get(id);
        // if (item && item.resource_url.startsWith('/uploads/')) { ... delete file ... }

        db.prepare('DELETE FROM content_items WHERE id = ?').run(id);
        res.json({ success: true, message: 'Material deleted' });
    } catch (error) {
        console.error('Delete material error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== FORUM ENDPOINTS ====================

// Get all forum threads for a course
app.get('/api/forum/:courseId/threads', authenticateToken, async (req, res) => {
    try {
        const { courseId } = req.params;

        const threads = db.prepare(`
            SELECT 
                ft.*,
                u.name as author,
                u.id as author_id,
                (SELECT COUNT(*) FROM forum_replies WHERE thread_id = ft.id) as reply_count
            FROM forum_threads ft
            LEFT JOIN users u ON ft.user_id = u.id
            WHERE ft.course_id = ?
            ORDER BY ft.is_pinned DESC, ft.created_at DESC
        `).all(courseId);

        // Parse JSON fields and add reactions/comments
        const threadsWithData = threads.map(thread => {
            const reactions = db.prepare('SELECT * FROM forum_reactions WHERE thread_id = ? AND reply_id IS NULL').all(thread.id);
            const comments = db.prepare(`
                SELECT 
                    fr.*,
                    u.name as author,
                    u.id as author_id
                FROM forum_replies fr
                LEFT JOIN users u ON fr.user_id = u.id
                WHERE fr.thread_id = ? AND fr.parent_reply_id IS NULL
                ORDER BY fr.created_at ASC
            `).all(thread.id);

            // Get nested replies for each comment
            const commentsWithReplies = comments.map(comment => {
                const replies = db.prepare(`
                    SELECT 
                        fr.*,
                        u.name as author,
                        u.id as author_id
                    FROM forum_replies fr
                    LEFT JOIN users u ON fr.user_id = u.id
                    WHERE fr.parent_reply_id = ?
                    ORDER BY fr.created_at ASC
                `).all(comment.id);

                return {
                    ...comment,
                    reactions: db.prepare('SELECT * FROM forum_reactions WHERE reply_id = ?').all(comment.id),
                    replies: replies.map(reply => ({
                        ...reply,
                        reactions: db.prepare('SELECT * FROM forum_reactions WHERE reply_id = ?').all(reply.id)
                    }))
                };
            });

            return {
                ...thread,
                tags: thread.tags ? JSON.parse(thread.tags) : [],
                images: thread.images ? JSON.parse(thread.images) : [],
                pollOptions: thread.poll_options ? JSON.parse(thread.poll_options) : [],
                pollVotes: thread.poll_votes ? JSON.parse(thread.poll_votes) : {},
                reactions,
                comments: commentsWithReplies
            };
        });

        res.json({ threads: threadsWithData });
    } catch (error) {
        console.error('Get threads error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create a new forum thread
app.post('/api/forum/:courseId/threads', authenticateToken, async (req, res) => {
    try {
        const { courseId } = req.params;
        const {
            title,
            content,
            tags,
            category,
            isPinned,
            allowReplies,
            visibility,
            postType,
            images,
            videoUrl,
            linkUrl,
            pollQuestion,
            pollOptions,
            pollDuration,
            allowMultipleVotes
        } = req.body;

        const threadId = randomUUID();

        db.prepare(`
            INSERT INTO forum_threads (
                id, course_id, user_id, title, content, tags, category,
                is_pinned, allow_replies, visibility, post_type,
                images, video_url, link_url,
                poll_question, poll_options, poll_duration, allow_multiple_votes,
                poll_votes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `).run(
            threadId,
            courseId,
            req.user.id,
            title || null,
            content || null,
            tags ? JSON.stringify(tags) : null,
            category || 'general',
            isPinned ? 1 : 0,
            allowReplies !== false ? 1 : 0,
            visibility || 'all',
            postType || 'text',
            images ? JSON.stringify(images) : null,
            videoUrl || null,
            linkUrl || null,
            pollQuestion || null,
            pollOptions ? JSON.stringify(pollOptions) : null,
            pollDuration || null,
            allowMultipleVotes ? 1 : 0,
            '{}'
        );

        const thread = db.prepare(`
            SELECT 
                ft.*,
                u.name as author,
                u.id as author_id
            FROM forum_threads ft
            LEFT JOIN users u ON ft.user_id = u.id
            WHERE ft.id = ?
        `).get(threadId);

        res.json({
            thread: {
                ...thread,
                tags: thread.tags ? JSON.parse(thread.tags) : [],
                images: thread.images ? JSON.parse(thread.images) : [],
                pollOptions: thread.poll_options ? JSON.parse(thread.poll_options) : [],
                pollVotes: {},
                reactions: [],
                comments: []
            }
        });
    } catch (error) {
        console.error('Create thread error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Add reaction to thread
app.post('/api/forum/threads/:threadId/react', authenticateToken, async (req, res) => {
    try {
        const { threadId } = req.params;
        const { reactionType } = req.body;

        // Check if user already reacted
        const existing = db.prepare(`
            SELECT id FROM forum_reactions 
            WHERE thread_id = ? AND user_id = ? AND reply_id IS NULL
        `).get(threadId, req.user.id);

        if (existing) {
            // Update existing reaction
            db.prepare(`
                UPDATE forum_reactions 
                SET type = ?, created_at = datetime('now')
                WHERE id = ?
            `).run(reactionType, existing.id);
        } else {
            // Create new reaction
            db.prepare(`
                INSERT INTO forum_reactions (id, thread_id, user_id, type, created_at)
                VALUES (?, ?, ?, ?, datetime('now'))
            `).run(randomUUID(), threadId, req.user.id, reactionType);
        }

        res.json({ success: true });
    } catch (error) {
        console.error('React error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Reply to thread (comment)
app.post('/api/forum/threads/:threadId/reply', authenticateToken, async (req, res) => {
    try {
        const { threadId } = req.params;
        const { content, parentReplyId } = req.body;

        const replyId = randomUUID();

        db.prepare(`
            INSERT INTO forum_replies (id, thread_id, user_id, content, parent_reply_id, created_at)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
        `).run(replyId, threadId, req.user.id, content, parentReplyId || null);

        const reply = db.prepare(`
            SELECT 
                fr.*,
                u.name as author,
                u.id as author_id
            FROM forum_replies fr
            LEFT JOIN users u ON fr.user_id = u.id
            WHERE fr.id = ?
        `).get(replyId);

        res.json({
            comment: {
                ...reply,
                reactions: [],
                replies: []
            }
        });
    } catch (error) {
        console.error('Reply error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete thread
app.delete('/api/forum/threads/:threadId', authenticateToken, async (req, res) => {
    try {
        const { threadId } = req.params;

        // Check if user is author or admin
        const thread = db.prepare('SELECT user_id FROM forum_threads WHERE id = ?').get(threadId);

        if (!thread) {
            return res.status(404).json({ error: 'Thread not found' });
        }

        if (thread.user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Permission denied' });
        }

        // Delete thread and all related data (cascading)
        db.prepare('DELETE FROM forum_reactions WHERE thread_id = ?').run(threadId);
        db.prepare('DELETE FROM forum_replies WHERE thread_id = ?').run(threadId);
        db.prepare('DELETE FROM forum_threads WHERE id = ?').run(threadId);

        res.json({ success: true });
    } catch (error) {
        console.error('Delete thread error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Vote on poll
app.post('/api/forum/threads/:threadId/vote', authenticateToken, async (req, res) => {
    try {
        const { threadId } = req.params;
        const { optionIndex } = req.body;

        const thread = db.prepare('SELECT poll_votes, allow_multiple_votes FROM forum_threads WHERE id = ?').get(threadId);

        if (!thread) {
            return res.status(404).json({ error: 'Thread not found' });
        }

        let pollVotes = thread.poll_votes ? JSON.parse(thread.poll_votes) : {};

        // Initialize option if doesn't exist
        if (!pollVotes[optionIndex]) {
            pollVotes[optionIndex] = 0;
        }

        // Increment vote
        pollVotes[optionIndex]++;

        db.prepare('UPDATE forum_threads SET poll_votes = ? WHERE id = ?')
            .run(JSON.stringify(pollVotes), threadId);

        res.json({ success: true, pollVotes });
    } catch (error) {
        console.error('Vote error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

registerDriveRoutes(app, authenticateToken, upload);
initializeDrive();

// Initialize DB
import db, { initDB } from './db.js';
initDB();

app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
});
