import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';

import {
    offersApi,
    Application,
    ApplicationStatus,
    STATUS_LABELS,
    resolveFileUrl,
    getApiErrorMessage,
} from '../../services/offersApi';
import { useAppTheme } from '../../context/ThemeContext';
import type { RootStackParamList } from '../../navigation/types';

import { showAlert } from '../../utils/alert';
type Props = NativeStackScreenProps<RootStackParamList, 'OfferApplications'>;

const STATUS_ORDER: ApplicationStatus[] = ['pending', 'reviewed', 'accepted', 'rejected'];

export default function OfferApplicationsScreen({ navigation, route }: Props) {
    const { offerId, offerTitle } = route.params;
    const { colors, isDark } = useAppTheme();
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const fetchApplications = async (isManualRefresh = false) => {
        if (isManualRefresh) setRefreshing(true);
        try {
            setApplications(await offersApi.offerApplications(offerId));
        } catch (err) {
            showAlert('Erreur', getApiErrorMessage(err, 'Impossible de charger les candidatures.'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            // fetchApplications gère ses erreurs (try/catch) : promesse volontairement non attendue
            void fetchApplications();
        }, [offerId])
    );

    const changeStatus = async (app: Application, status: ApplicationStatus) => {
        if (app.status === status) return;
        setUpdatingId(app.id);
        try {
            const updated = await offersApi.updateApplicationStatus(app.id, status);
            setApplications(prev => prev.map(a => (a.id === app.id ? { ...a, status: updated.status } : a)));
        } catch (err) {
            showAlert('Erreur', getApiErrorMessage(err, 'Mise à jour impossible.'));
        } finally {
            setUpdatingId(null);
        }
    };

    const openCv = (app: Application) => {
        const url = resolveFileUrl(app.cv_url);
        if (url) {
            Linking.openURL(url).catch(() => showAlert('Erreur', "Impossible d'ouvrir le CV."));
        }
    };

    const renderItem = ({ item }: { item: Application }) => (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.row}>
                <View style={[styles.avatar, { backgroundColor: colors.surfaceContainer }]}>
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                        {(item.user?.first_name?.[0] ?? '?').toUpperCase()}
                        {(item.user?.last_name?.[0] ?? '').toUpperCase()}
                    </Text>
                </View>
                <View style={styles.flex}>
                    <Text style={[styles.name, { color: colors.onSurface }]}>
                        {item.user ? `${item.user.first_name} ${item.user.last_name}` : `Étudiant #${item.user_id}`}
                    </Text>
                    <Text style={[styles.sub, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
                        {[item.user?.filiere, item.user?.promo].filter(Boolean).join(' · ') || item.user?.email}
                    </Text>
                </View>
                <TouchableOpacity
                    style={[styles.cvBtn, { backgroundColor: colors.surfaceContainer }]}
                    onPress={() => openCv(item)}
                >
                    <MaterialIcons name="picture-as-pdf" size={18} color={colors.primary} />
                    <Text style={[styles.cvText, { color: colors.primary }]}>CV</Text>
                </TouchableOpacity>
            </View>

            {item.message ? (
                <Text style={[styles.message, { color: colors.onSurface }]}>« {item.message} »</Text>
            ) : null}

            <View style={[styles.statusRow, { borderTopColor: colors.surfaceContainerLow }]}>
                {updatingId === item.id ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                    STATUS_ORDER.map(s => {
                        const active = item.status === s;
                        return (
                            <TouchableOpacity
                                key={s}
                                onPress={() => changeStatus(item, s)}
                                style={[
                                    styles.statusChip,
                                    {
                                        backgroundColor: active ? colors.primary : 'transparent',
                                        borderColor: active ? colors.primary : colors.outlineVariant,
                                    },
                                ]}
                            >
                                <Text style={[styles.statusChipText, { color: active ? colors.onPrimary : colors.onSurfaceVariant }]}>
                                    {STATUS_LABELS[s]}
                                </Text>
                            </TouchableOpacity>
                        );
                    })
                )}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            <View style={[styles.header, { borderBottomColor: colors.surfaceContainerHighest }]}>
                <TouchableOpacity
                    style={[styles.backButton, { backgroundColor: colors.surfaceContainerLow }]}
                    onPress={() => navigation.goBack()}
                    activeOpacity={0.7}
                >
                    <MaterialIcons name="arrow-back" size={22} color={colors.onSurface} />
                </TouchableOpacity>
                <View style={styles.flex}>
                    <Text style={[styles.headerCategory, { color: colors.secondary }]}>
                        Candidatures ({applications.length})
                    </Text>
                    <Text style={[styles.headerTitle, { color: colors.onSurface }]} numberOfLines={1}>
                        {offerTitle}
                    </Text>
                </View>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={applications}
                    keyExtractor={item => String(item.id)}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => fetchApplications(true)}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <MaterialIcons name="people-outline" size={48} color={colors.outline} />
                            <Text style={[styles.emptyText, { color: colors.outline }]}>
                                Aucune candidature pour cette offre.
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    flex: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, gap: 12 },
    backButton: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
    headerCategory: { fontFamily: 'Inter-Bold', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
    headerTitle: { fontFamily: 'Syne-Bold', fontSize: 17 },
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
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
    avatarText: { fontFamily: 'Poppins-SemiBold', fontSize: 14 },
    name: { fontFamily: 'Poppins-SemiBold', fontSize: 14 },
    sub: { fontFamily: 'Inter-Regular', fontSize: 12 },
    cvBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    cvText: { fontFamily: 'Inter-Bold', fontSize: 12 },
    message: { fontFamily: 'Inter-Regular', fontSize: 13, fontStyle: 'italic', marginTop: 10 },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
    statusChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, borderWidth: 1 },
    statusChipText: { fontFamily: 'Inter-SemiBold', fontSize: 11 },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Inter-Regular', fontSize: 14, textAlign: 'center' },
});
