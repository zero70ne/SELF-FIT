// API Configuration
const API_BASE = 'http://localhost:3000/api';

// API Helper Functions
class FitnessAPI {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Contact form submission
    static async submitContact(formData) {
        return this.request('/contact', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
    }

    // User registration
    static async register(userData) {
        return this.request('/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    // User login
    static async login(credentials) {
        return this.request('/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    // Save BMI record
    static async saveBMI(bmiData) {
        return this.request('/bmi', {
            method: 'POST',
            body: JSON.stringify(bmiData)
        });
    }

    // Get BMI history
    static async getBMIHistory(userId) {
        return this.request(`/bmi/${userId}`);
    }

    // Log workout
    static async logWorkout(workoutData) {
        return this.request('/workout', {
            method: 'POST',
            body: JSON.stringify(workoutData)
        });
    }

    // Get user stats
    static async getUserStats(userId) {
        return this.request(`/stats/${userId}`);
    }
}

// User Management
class UserManager {
    static getCurrentUser() {
        const token = localStorage.getItem('fitness_token');
        const user = localStorage.getItem('fitness_user');
        
        if (token && user) {
            return JSON.parse(user);
        }
        return null;
    }

    static setCurrentUser(token, user) {
        localStorage.setItem('fitness_token', token);
        localStorage.setItem('fitness_user', JSON.stringify(user));
    }

    static logout() {
        localStorage.removeItem('fitness_token');
        localStorage.removeItem('fitness_user');
        location.reload();
    }

    static isLoggedIn() {
        return !!this.getCurrentUser();
    }
}