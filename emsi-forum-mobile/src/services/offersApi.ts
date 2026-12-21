import api from './api';

export type OfferType = 'stage' | 'pfe' | 'emploi';
export type ApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

export interface EnterpriseMini {
    id: number;
    name: string;
    logo_url?: string | null;
    category?: string | null;
}

export interface Offer {
    id: number;
    title: string;
    description: string;
    offer_type: OfferType;
    location?: string | null;
    duration?: string | null;
    skills?: string | null;
    enterprise_id: number;
    is_active: boolean;
    created_at?: string | null;
    enterprise?: EnterpriseMini | null;
    has_applied: boolean;
    application_status?: ApplicationStatus | null;
    applications_count: number;
}

export interface OfferPayload {
    title: string;
    description: string;
    offer_type: OfferType;
    location?: string | null;
    duration?: string | null;
    skills?: string | null;
    enterprise_id: number;
}

export interface Applicant {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    filiere?: string | null;
    promo?: string | null;
    skills?: string | null;
}

export interface Application {
    id: number;
    offer_id: number;
    user_id: number;
    status: ApplicationStatus;
    cv_url: string;
    message?: string | null;
    created_at?: string | null;
    offer?: {
        id: number;
        title: string;
        offer_type: OfferType;
        enterprise?: EnterpriseMini | null;
    } | null;
    user?: Applicant | null;
}

export interface OfferFilters {
    offer_type?: OfferType;
    enterprise_id?: number;
    q?: string;
    skills?: string;
    include_inactive?: boolean;
}

export const OFFER_TYPE_LABELS: Record<OfferType, string> = {
    pfe: 'PFE',
    stage: 'Stage',
    emploi: 'Emploi',
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
    pending: 'En attente',
    reviewed: 'Consultée',
    accepted: 'Acceptée',
    rejected: 'Refusée',
};

/** Construit une URL absolue pour un fichier servi par le backend (logos, CV). */
export const resolveFileUrl = (path?: string | null): string | null => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseURL = (api.defaults.baseURL || '').replace(/\/$/, '');
    return `${baseURL}${path.startsWith('/') ? '' : '/'}${path}`;
};

/** Extrait le message d'erreur renvoyé par FastAPI ({ detail }). */
export const getApiErrorMessage = (error: any, fallback: string): string => {
    const detail = error?.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
    return fallback;
};

export const offersApi = {
    list: (filters: OfferFilters = {}) =>
        api.get<Offer[]>('/api/offers/', { params: filters }).then(r => r.data),

    get: (id: number) => api.get<Offer>(`/api/offers/${id}`).then(r => r.data),

    create: (payload: OfferPayload) => api.post<Offer>('/api/offers/', payload).then(r => r.data),

    update: (id: number, payload: Partial<OfferPayload> & { is_active?: boolean }) =>
        api.put<Offer>(`/api/offers/${id}`, payload).then(r => r.data),

    remove: (id: number) => api.delete(`/api/offers/${id}`),

    apply: (id: number, message?: string) =>
        api.post<Application>(`/api/offers/${id}/apply`, { message: message || null }).then(r => r.data),

    withdraw: (id: number) => api.delete(`/api/offers/${id}/apply`),

    myApplications: () => api.get<Application[]>('/api/offers/my-applications').then(r => r.data),

    offerApplications: (id: number) =>
        api.get<Application[]>(`/api/offers/${id}/applications`).then(r => r.data),

    updateApplicationStatus: (applicationId: number, status: ApplicationStatus) =>
        api.patch<Application>(`/api/offers/applications/${applicationId}`, { status }).then(r => r.data),
};
