// API Service - Connects frontend to backend
const API_URL = 'http://localhost:3002/api';

const getToken = () => localStorage.getItem('token');
const setToken = (token) => localStorage.setItem('token', token);
const removeToken = () => localStorage.removeItem('token');

async function apiFetch(endpoint, options = {}) {
    const token = getToken();

    const config = {
        ...options,
        headers: {
            ...options.headers,
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' })
        }
    };

    const response = await fetch(`${API_URL}${endpoint}`, config);

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Network error' }));
        throw new Error(error.error || 'Request failed');
    }

    return response.json();
}

export const authAPI = {
    login: async (email, password) => {
        const data = await apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        if (data.token) setToken(data.token);
        return data.user;
    },
    me: async () => apiFetch('/auth/me'),
    logout: () => removeToken()
};

export const coursesAPI = {
    getAll: async () => apiFetch('/courses'),
    getModules: async (courseId) => apiFetch(`/courses/${courseId}/modules`),
    createModule: async (courseId, moduleData) => apiFetch(`/courses/${courseId}/modules`, {
        method: 'POST',
        body: JSON.stringify(moduleData)
    }),
    getPosts: async (courseId) => apiFetch(`/courses/${courseId}/posts`),
    createPost: async (courseId, postData) => apiFetch(`/courses/${courseId}/posts`, {
        method: 'POST',
        body: JSON.stringify(postData)
    }),
    getRanking: async (courseId) => apiFetch(`/courses/${courseId}/ranking`),
    create: async (courseData) => apiFetch('/courses', {
        method: 'POST',
        body: JSON.stringify(courseData)
    }),
    update: async (id, courseData) => apiFetch(`/courses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(courseData)
    }),
    updateModule: async (id, moduleData) => apiFetch(`/modules/${id}`, {
        method: 'PUT',
        body: JSON.stringify(moduleData)
    }),
    deleteModule: async (id) => apiFetch(`/modules/${id}`, {
        method: 'DELETE'
    })
};

export const usersAPI = {
    getAll: async () => apiFetch('/users'),
    create: async (userData) => apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify(userData)
    }),
    update: async (id, userData) => apiFetch(`/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData)
    }),
    delete: async (id) => apiFetch(`/users/${id}`, {
        method: 'DELETE'
    })
};

export const chatAPI = {
    getMessages: async (classId = 'global') => apiFetch(`/chat/${classId}`),
    sendMessage: async (classId = 'global', content) => apiFetch(`/chat/${classId}`, {
        method: 'POST',
        body: JSON.stringify({ content })
    })
};

export const eventsAPI = {
    getAll: async () => apiFetch('/events'),
    create: async (eventData) => apiFetch('/events', {
        method: 'POST',
        body: JSON.stringify(eventData)
    })
};

export const enrollmentAPI = {
    enroll: async (enrollmentData) => apiFetch(`/classes/${enrollmentData.classId}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ studentId: enrollmentData.studentId })
    }),
    getStudentClasses: async (studentId) => {
        // El backend ya filtra por el usuario autenticado en /classes
        const data = await apiFetch('/classes');
        return data; // El backend devuelve { success: true, classes: [] }
    }
};

export const forumAPI = {
    getThreads: async (classId) => apiFetch(`/forum/${classId}/threads`),
    createThread: async (classId, threadData) => apiFetch(`/forum/${classId}/threads`, {
        method: 'POST',
        body: JSON.stringify(threadData)
    }),
    reactToThread: async (threadId, reactionType) => apiFetch(`/forum/threads/${threadId}/react`, {
        method: 'POST',
        body: JSON.stringify({ reactionType })
    }),
    reply: async (threadId, content, parentReplyId = null) => apiFetch(`/forum/threads/${threadId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content, parentReplyId })
    }),
    deleteThread: async (threadId) => apiFetch(`/forum/threads/${threadId}`, {
        method: 'DELETE'
    }),
    voteOnPoll: async (threadId, optionIndex) => apiFetch(`/forum/threads/${threadId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionIndex })
    })
};

export const settingsAPI = {
    getAll: async () => apiFetch('/settings'),
    update: async (settings) => apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
    })
};

export const credentialsAPI = {
    getAll: async () => apiFetch('/credentials'),
    create: async (userData) => apiFetch('/credentials', {
        method: 'POST',
        body: JSON.stringify(userData)
    }),
    update: async (id, userData) => apiFetch(`/credentials/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData)
    }),
    delete: async (id) => apiFetch(`/credentials/${id}`, {
        method: 'DELETE'
    }),
    exportCSV: async () => {
        const token = getToken();
        const response = await fetch(`${API_URL}/credentials/export/csv`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error('Error al exportar');
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `credenciales_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }
};

export const classesAPI = {
    getAll: async () => {
        const data = await apiFetch('/classes');
        return data.classes || [];
    },
    create: async (classData) => {
        const data = await apiFetch('/classes', {
            method: 'POST',
            body: JSON.stringify(classData)
        });
        return data.class;
    },
    update: async (id, classData) => apiFetch(`/classes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(classData)
    }),
    delete: async (id) => apiFetch(`/classes/${id}`, {
        method: 'DELETE'
    })
};

export const materialsAPI = {
    getAll: async (courseId) => {
        const data = await apiFetch(`/courses/${courseId}/materials`);
        return data.materials || [];
    },
    create: async (courseId, materialData) => {
        const data = await apiFetch(`/courses/${courseId}/materials`, {
            method: 'POST',
            body: JSON.stringify(materialData)
        });
        return data.material;
    },
    delete: async (id) => apiFetch(`/materials/${id}`, {
        method: 'DELETE'
    }),
    upload: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const token = getToken();

        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error('Upload failed');
        }
        return response.json();
    },
    driveUpload: async (file, classId) => {
        const formData = new FormData();
        formData.append('file', file);
        if (classId) formData.append('classId', classId);

        const token = getToken();

        const response = await fetch(`${API_URL}/drive/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Upload failed' }));
            throw new Error(error.error || 'Upload failed');
        }
        return response.json();
    }
};

export default {
    auth: authAPI,
    courses: coursesAPI,
    classes: classesAPI,
    users: usersAPI,
    chat: chatAPI,
    events: eventsAPI,
    enrollment: enrollmentAPI,
    forum: forumAPI,
    settings: settingsAPI,
    credentials: credentialsAPI,
    materials: materialsAPI,
    quizzes: {
        create: async (courseId, quizData) => apiFetch(`/courses/${courseId}/quizzes`, {
            method: 'POST',
            body: JSON.stringify(quizData)
        }),
        submit: async (quizId, submissionData) => apiFetch(`/quiz/${quizId}/submit`, {
            method: 'POST',
            body: JSON.stringify(submissionData)
        })
    }
};
