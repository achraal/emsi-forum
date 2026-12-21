import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    Modal,
    ScrollView,
    Image,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';

import api from '../../services/api';
import {
    offersApi,
    Offer,
    OfferType,
    OFFER_TYPE_LABELS,
    STATUS_LABELS,
    resolveFileUrl,
    getApiErrorMessage,
} from '../../services/offersApi';
import { useAuthStore } from '../../store/authStore';
import { useAppTheme } from '../../context/ThemeContext';
import { Enterprise, RootStackParamList } from '../../navigation/types';

import { showAlert } from '../../utils/alert';
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type TypeFilter = 'all' | OfferType;

const TYPE_FILTERS: { key: TypeFilter; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'pfe', label: 'PFE' },
    { key: 'stage', label: 'Stage' },
    { key: 'emploi', label: 'Emploi' },
];

const EMPTY_FORM = {
    title: '',
    description: '',
    offer_type: 'pfe' as OfferType,
    location: '',
    duration: '',
    skills: '',
    enterprise_id: null as number | null,
};

export default function OffersScreen() {
    const { colors, isDark } = useAppTheme();
    const navigation = useNavigation<NavigationProp>();
    const { user } = useAuthStore();
    const canManage = user?.role === 'admin' || user?.role === 'recruiter';

    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
    const [expanded, setExpanded] = useState<Record<number, boolean>>({});
    const [applyingId, setApplyingId] = useState<number | null>(null);

    // Formulaire de création (Admin / Recruteur)
    const [modalVisible, setModalVisible] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
    const [enterpriseSearch, setEnterpriseSearch] = useState('');

    // Recherche avec anti-rebond pour éviter un appel API par frappe
    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
        return () => clearTimeout(t);
    }, [search]);

    const fetchOffers = useCallback(async (isManualRefresh = false) => {
        if (isManualRefresh) setRefreshing(true);
        try {
            const data = await offersApi.list({
                q: debouncedSearch || undefined,
                offer_type: typeFilter === 'all' ? undefined : typeFilter,
            });
            setOffers(data);
        } catch (err) {
            console.log('Erreur de chargement des offres :', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [debouncedSearch, typeFilter]);

    useFocusEffect(
        useCallback(() => {
            fetchOffers();
        }, [fetchOffers])
    );

    // ---------------------------------------------------------------------
    // Candidature Express
    // ---------------------------------------------------------------------
    const doApply = async (offer: Offer) => {
        setApplyingId(offer.id);
        try {
            await offersApi.apply(offer.id);
            setOffers(prev =>
                prev.map(o =>
                    o.id === offer.id
                        ? { ...o, has_applied: true, application_status: 'pending', applications_count: o.applications_count + 1 }
                        : o
                )
            );
            showAlert('Candidature envoyée ✅', `Votre CV a été transmis à ${offer.enterprise?.name ?? "l'entreprise"}.`);
        } catch (err: any) {
            const status = err?.response?.status;
            const message = getApiErrorMessage(err, "Impossible d'envoyer la candidature.");
            if (status === 400 && message.toLowerCase().includes('cv')) {
                showAlert('CV manquant', message, [
                    { text: 'Plus tard', style: 'cancel' },
                    { text: 'Déposer mon CV', onPress: () => navigation.navigate('MainTabs', { screen: 'Profil' }) },
                ]);
            } else if (status === 409) {
                setOffers(prev => prev.map(o => (o.id === offer.id ? { ...o, has_applied: true } : o)));
                showAlert('Déjà postulé', message);
            } else {
                showAlert('Erreur', message);
            }
        } finally {
            setApplyingId(null);
        }
    };

    const handleApply = (offer: Offer) => {
        showAlert(
            'Candidature Express',
            `Postuler à « ${offer.title} » avec le CV de votre profil ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Postuler', onPress: () => doApply(offer) },
            ]
        );
    };

    // ---------------------------------------------------------------------
    // Gestion (Admin / Recruteur)
    // ---------------------------------------------------------------------
    const openCreateModal = async () => {
        setForm(EMPTY_FORM);
        setEnterpriseSearch('');
        setModalVisible(true);
        if (enterprises.length === 0) {
            try {
                const res = await api.get<Enterprise[]>('/api/enterprises/');
                setEnterprises(res.data);
            } catch (err) {
                console.log('Erreur chargement entreprises :', err);
            }
        }
    };

    const handleCreate = async () => {
        if (!form.enterprise_id) {
            showAlert('Champ requis', 'Veuillez choisir une entreprise.');
            return;
        }
        if (form.title.trim().length < 3 || form.description.trim().length < 10) {
            showAlert('Champs requis', 'Titre (3 caractères min.) et description (10 caractères min.) obligatoires.');
            return;
        }
        setSaving(true);
        try {
            await offersApi.create({
                title: form.title.trim(),
                description: form.description.trim(),
                offer_type: form.offer_type,
                location: form.location.trim() || null,
                duration: form.duration.trim() || null,
                skills: form.skills.trim() || null,
                enterprise_id: form.enterprise_id,
            });
            setModalVisible(false);
            fetchOffers();
        } catch (err) {
            showAlert('Erreur', getApiErrorMessage(err, "Impossible de créer l'offre."));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (offer: Offer) => {
        showAlert('Supprimer', `Supprimer l'offre « ${offer.title} » et ses candidatures ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await offersApi.remove(offer.id);
                        setOffers(prev => prev.filter(o => o.id !== offer.id));
                    } catch (err) {
                        showAlert('Erreur', getApiErrorMessage(err, 'Suppression impossible.'));
                    }
                },
            },
        ]);
    };

    const filteredEnterprises = useMemo(() => {
        const term = enterpriseSearch.trim().toLowerCase();
        const list = term ? enterprises.filter(e => e.name.toLowerCase().includes(term)) : enterprises;
        return list.slice(0, 30);
    }, [enterprises, enterpriseSearch]);

    // ---------------------------------------------------------------------
    // Rendu
    // ---------------------------------------------------------------------
    const typeColors = (type: OfferType) => {
        if (type === 'pfe') return { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };
        if (type === 'stage') return { bg: colors.tertiaryFixed, fg: colors.onTertiaryFixedVariant };
        return { bg: colors.surfaceContainerHigh, fg: colors.onSurfaceVariant };
    };

    const renderOffer = ({ item }: { item: Offer }) => {
        const logo = resolveFileUrl(item.enterprise?.logo_url);
        const tc = typeColors(item.offer_type);
        const isExpanded = !!expanded[item.id];
        const skills = (item.skills || '').split(',').map(s => s.trim()).filter(Boolean);

        return (
            <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                {/* Entreprise + type */}
                <View style={styles.cardHeader}>
                    <View style={[styles.logoBox, { backgroundColor: colors.surfaceContainer }]}>
                        {logo ? (
                            <Image source={{ uri: logo }} style={styles.logo} />
                        ) : (
                            <Text style={[styles.logoInitial, { color: colors.primary }]}>
                                {(item.enterprise?.name || '?').charAt(0).toUpperCase()}
                            </Text>
                        )}
                    </View>
                    <View style={styles.headerText}>
                        <Text style={[styles.enterpriseName, { color: colors.secondary }]} numberOfLines={1}>
                            {item.enterprise?.name ?? 'Entreprise'}
                        </Text>
                        <Text style={[styles.offerTitle, { color: colors.onSurface }]} numberOfLines={2}>
                            {item.title}
                        </Text>
                    </View>
                    <View style={[styles.typeBadge, { backgroundColor: tc.bg }]}>
                        <Text style={[styles.typeBadgeText, { color: tc.fg }]}>{OFFER_TYPE_LABELS[item.offer_type]}</Text>
                    </View>
                </View>

                {/* Méta : lieu / durée */}
                {(item.location || item.duration) && (
                    <View style={styles.metaRow}>
                        {item.location ? (
                            <View style={styles.metaItem}>
                                <MaterialIcons name="place" size={14} color={colors.outline} />
                                <Text style={[styles.metaText, { color: colors.onSurfaceVariant }]}>{item.location}</Text>
                            </View>
                        ) : null}
                        {item.duration ? (
                            <View style={styles.metaItem}>
                                <MaterialIcons name="schedule" size={14} color={colors.outline} />
                                <Text style={[styles.metaText, { color: colors.onSurfaceVariant }]}>{item.duration}</Text>
                            </View>
                        ) : null}
                    </View>
                )}

                {/* Description */}
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setExpanded(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                >
                    <Text
                        style={[styles.description, { color: colors.onSurface }]}
                        numberOfLines={isExpanded ? undefined : 3}
                    >
                        {item.description}
                    </Text>
                    <Text style={[styles.readMore, { color: colors.primary }]}>
                        {isExpanded ? 'Voir moins' : 'Voir plus'}
                    </Text>
                </TouchableOpacity>

                {/* Compétences */}
                {skills.length > 0 && (
                    <View style={styles.skillsRow}>
                        {skills.map(skill => (
                            <View key={skill} style={[styles.skillChip, { backgroundColor: colors.surfaceContainerLow }]}>
                                <Text style={[styles.skillText, { color: colors.onSurfaceVariant }]}>{skill}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Actions */}
                <View style={[styles.cardFooter, { borderTopColor: colors.surfaceContainerLow }]}>
                    {canManage ? (
                        <>
                            <TouchableOpacity
                                style={[styles.secondaryBtn, { borderColor: colors.outlineVariant }]}
                                onPress={() =>
                                    navigation.navigate('OfferApplications', { offerId: item.id, offerTitle: item.title })
                                }
                            >
                                <MaterialIcons name="people-outline" size={18} color={colors.primary} />
                                <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
                                    Candidatures ({item.applications_count})
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.iconBtn, { backgroundColor: colors.errorContainer }]}
                                onPress={() => handleDelete(item)}
                            >
                                <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                            </TouchableOpacity>
                        </>
                    ) : item.has_applied ? (
                        <View style={[styles.appliedBtn, { backgroundColor: colors.surfaceContainer }]}>
                            <MaterialIcons name="check-circle" size={18} color={colors.primary} />
                            <Text style={[styles.appliedText, { color: colors.primary }]}>
                                Déjà postulé
                                {item.application_status ? ` · ${STATUS_LABELS[item.application_status]}` : ''}
                            </Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={[styles.applyBtn, { backgroundColor: colors.primary }]}
                            onPress={() => handleApply(item)}
                            disabled={applyingId === item.id}
                            activeOpacity={0.85}
                        >
                            {applyingId === item.id ? (
                                <ActivityIndicator size="small" color={colors.onPrimary} />
                            ) : (
                                <>
                                    <MaterialIcons name="flash-on" size={18} color={colors.onPrimary} />
                                    <Text style={[styles.applyText, { color: colors.onPrimary }]}>Candidature Express</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            {/* Header */}
            <View style={[styles.header, { borderBottomColor: colors.surfaceContainerHighest }]}>
                <View style={styles.headerTitleCol}>
                    <Text style={[styles.headerCategory, { color: colors.secondary }]}>Forum Entreprises EMSI</Text>
                    <Text style={[styles.headerTitle, { color: colors.onSurface }]}>Offres Stages & PFE</Text>
                </View>
                {canManage ? (
                    <TouchableOpacity
                        style={[styles.headerBtn, { backgroundColor: colors.primary }]}
                        onPress={openCreateModal}
                    >
                        <MaterialIcons name="add" size={22} color={colors.onPrimary} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[styles.headerPill, { backgroundColor: colors.surfaceContainerLow }]}
                        onPress={() => navigation.navigate('MyApplications')}
                    >
                        <MaterialIcons name="assignment" size={18} color={colors.primary} />
                        <Text style={[styles.headerPillText, { color: colors.primary }]}>Mes candidatures</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Recherche + filtres */}
            <View style={styles.filtersBlock}>
                <View style={[styles.searchBox, { backgroundColor: colors.surfaceContainerLow }]}>
                    <MaterialIcons name="search" size={20} color={colors.outline} />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Rechercher un poste, une entreprise…"
                        placeholderTextColor={colors.outline}
                        style={[styles.searchInput, { color: colors.onSurface }]}
                        returnKeyType="search"
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <MaterialIcons name="close" size={18} color={colors.outline} />
                        </TouchableOpacity>
                    )}
                </View>
                <View style={styles.chipsRow}>
                    {TYPE_FILTERS.map(f => {
                        const active = typeFilter === f.key;
                        return (
                            <TouchableOpacity
                                key={f.key}
                                onPress={() => setTypeFilter(f.key)}
                                style={[
                                    styles.chip,
                                    {
                                        backgroundColor: active ? colors.primary : colors.surfaceContainerLowest,
                                        borderColor: active ? colors.primary : colors.outlineVariant,
                                    },
                                ]}
                            >
                                <Text style={[styles.chipText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}>
                                    {f.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={offers}
                    keyExtractor={item => String(item.id)}
                    renderItem={renderOffer}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => fetchOffers(true)}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <MaterialIcons name="work-outline" size={48} color={colors.outline} />
                            <Text style={[styles.emptyText, { color: colors.outline }]}>
                                Aucune offre ne correspond à votre recherche.
                            </Text>
                        </View>
                    }
                />
            )}

            {/* Modal de création d'offre */}
            <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={[styles.modalOverlay, { backgroundColor: colors.inverseSurface }]}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Nouvelle offre</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <MaterialIcons name="close" size={24} color={colors.onSurfaceVariant} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
                            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Entreprise *</Text>
                            <TextInput
                                value={enterpriseSearch}
                                onChangeText={setEnterpriseSearch}
                                placeholder="Filtrer les entreprises…"
                                placeholderTextColor={colors.outline}
                                style={[styles.input, { color: colors.onSurface, backgroundColor: colors.surfaceContainerLow }]}
                            />
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.enterpriseScroll}>
                                {filteredEnterprises.map(e => {
                                    const active = form.enterprise_id === Number(e.id);
                                    return (
                                        <TouchableOpacity
                                            key={String(e.id)}
                                            onPress={() => setForm(f => ({ ...f, enterprise_id: Number(e.id) }))}
                                            style={[
                                                styles.chip,
                                                {
                                                    backgroundColor: active ? colors.primary : colors.surfaceContainerLowest,
                                                    borderColor: active ? colors.primary : colors.outlineVariant,
                                                    marginRight: 8,
                                                },
                                            ]}
                                        >
                                            <Text style={[styles.chipText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}>
                                                {e.name}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>

                            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Type *</Text>
                            <View style={styles.chipsRow}>
                                {(['pfe', 'stage', 'emploi'] as OfferType[]).map(t => {
                                    const active = form.offer_type === t;
                                    return (
                                        <TouchableOpacity
                                            key={t}
                                            onPress={() => setForm(f => ({ ...f, offer_type: t }))}
                                            style={[
                                                styles.chip,
                                                {
                                                    backgroundColor: active ? colors.primary : colors.surfaceContainerLowest,
                                                    borderColor: active ? colors.primary : colors.outlineVariant,
                                                },
                                            ]}
                                        >
                                            <Text style={[styles.chipText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}>
                                                {OFFER_TYPE_LABELS[t]}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {([
                                { key: 'title', label: 'Titre *', placeholder: 'PFE - Développeur Full Stack' },
                                { key: 'location', label: 'Lieu', placeholder: 'Casablanca' },
                                { key: 'duration', label: 'Durée', placeholder: '6 mois' },
                                { key: 'skills', label: 'Compétences (séparées par des virgules)', placeholder: 'React, Node.js, Docker' },
                            ] as const).map(field => (
                                <View key={field.key}>
                                    <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>{field.label}</Text>
                                    <TextInput
                                        value={form[field.key]}
                                        onChangeText={v => setForm(f => ({ ...f, [field.key]: v }))}
                                        placeholder={field.placeholder}
                                        placeholderTextColor={colors.outline}
                                        style={[styles.input, { color: colors.onSurface, backgroundColor: colors.surfaceContainerLow }]}
                                    />
                                </View>
                            ))}

                            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Description *</Text>
                            <TextInput
                                value={form.description}
                                onChangeText={v => setForm(f => ({ ...f, description: v }))}
                                placeholder="Missions, profil recherché…"
                                placeholderTextColor={colors.outline}
                                multiline
                                style={[
                                    styles.input,
                                    styles.textArea,
                                    { color: colors.onSurface, backgroundColor: colors.surfaceContainerLow },
                                ]}
                            />
                        </ScrollView>

                        <TouchableOpacity
                            style={[styles.applyBtn, { backgroundColor: colors.primary, marginTop: 8 }]}
                            onPress={handleCreate}
                            disabled={saving}
                        >
                            {saving ? (
                                <ActivityIndicator size="small" color={colors.onPrimary} />
                            ) : (
                                <Text style={[styles.applyText, { color: colors.onPrimary }]}>Publier l'offre</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    /* Header */
    header: {
        height: 64,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
    },
    headerTitleCol: { justifyContent: 'center' },
    headerCategory: { fontFamily: 'Inter-Bold', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
    headerTitle: { fontFamily: 'Syne-Bold', fontSize: 17 },
    headerBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
    headerPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18 },
    headerPillText: { fontFamily: 'Poppins-SemiBold', fontSize: 12 },

    /* Filtres */
    filtersBlock: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
    searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, paddingHorizontal: 12, height: 44, gap: 8 },
    searchInput: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 14 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, borderWidth: 1 },
    chipText: { fontFamily: 'Poppins-SemiBold', fontSize: 12 },

    /* Liste */
    list: { padding: 16, gap: 12, flexGrow: 1 },
    card: {
        padding: 16,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 2,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    logoBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
    logo: { width: 44, height: 44, resizeMode: 'contain' },
    logoInitial: { fontFamily: 'Syne-Bold', fontSize: 20 },
    headerText: { flex: 1 },
    enterpriseName: { fontFamily: 'Inter-Bold', fontSize: 12 },
    offerTitle: { fontFamily: 'Poppins-SemiBold', fontSize: 15, lineHeight: 20 },
    typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' },
    typeBadgeText: { fontFamily: 'Inter-Bold', fontSize: 11 },

    metaRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaText: { fontFamily: 'Inter-Regular', fontSize: 12 },

    description: { fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 20, marginTop: 10 },
    readMore: { fontFamily: 'Inter-SemiBold', fontSize: 12, marginTop: 4 },

    skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    skillChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    skillText: { fontFamily: 'Inter-Regular', fontSize: 11 },

    cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
    applyBtn: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
    },
    applyText: { fontFamily: 'Poppins-SemiBold', fontSize: 14 },
    appliedBtn: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
    },
    appliedText: { fontFamily: 'Poppins-SemiBold', fontSize: 13 },
    secondaryBtn: {
        flex: 1,
        height: 42,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
    },
    secondaryBtnText: { fontFamily: 'Poppins-SemiBold', fontSize: 13 },
    iconBtn: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

    /* Empty */
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Inter-Regular', fontSize: 14, textAlign: 'center' },

    /* Modal */
    modalOverlay: { flex: 1, justifyContent: 'flex-end' },
    modalContent: { maxHeight: '90%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    modalTitle: { fontFamily: 'Syne-Bold', fontSize: 18 },
    label: { fontFamily: 'Inter-SemiBold', fontSize: 12, marginTop: 12, marginBottom: 6 },
    input: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: 'Inter-Regular', fontSize: 14 },
    textArea: { minHeight: 100, textAlignVertical: 'top' },
    enterpriseScroll: { marginTop: 8 },
});
