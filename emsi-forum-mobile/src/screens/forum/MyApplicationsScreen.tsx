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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';

import {
    offersApi,
    Application,
    ApplicationStatus,
    OFFER_TYPE_LABELS,
    STATUS_LABELS,
    getApiErrorMessage,
} from '../../services/offersApi';
import { useAppTheme } from '../../context/ThemeContext';
import type { RootStackParamList } from '../../navigation/types';

import { showAlert } from '../../utils/alert';
type Props = NativeStackScreenProps<RootStackParamList, 'MyApplications'>;

const STATUS_ICONS: Record<ApplicationStatus, keyof typeof MaterialIcons.glyphMap> = {
    pending: 'hourglass-empty',
    reviewed: 'visibility',
    accepted: 'check-circle',
    rejected: 'cancel',
};

export default function MyApplicationsScreen({ navigation }: Props) {
    const { colors, isDark } = useAppTheme();
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const statusColors = (status: ApplicationStatus) => {
        switch (status) {
            case 'accepted':
                return { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer };
            case 'rejected':
                return { bg: colors.errorContainer, fg: colors.error };
            case 'reviewed':
                return { bg: colors.surfaceContainerHigh, fg: colors.primary };
            default:
                return { bg: colors.tertiaryFixed, fg: colors.onTertiaryFixedVariant };
        }
    };

    const fetchApplications = async (isManualRefresh = false) => {
        if (isManualRefresh) setRefreshing(true);
        try {
            setApplications(await offersApi.myApplications());
        } catch (err) {
            console.log('Erreur de chargement des candidatures :', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            // fetchApplications gère ses erreurs (try/catch) : promesse volontairement non attendue
            void fetchApplications();
        }, [])
    );

    const handleWithdraw = (app: Application) => {
        showAlert('Retirer la candidature', `Retirer votre candidature pour « ${app.offer?.title} » ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Retirer',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await offersApi.withdraw(app.offer_id);
                        setApplications(prev => prev.filter(a => a.id !== app.id));
                    } catch (err) {
                        showAlert('Erreur', getApiErrorMessage(err, 'Impossible de retirer la candidature.'));
                    }
                },
            },
        ]);
    };

    const renderItem = ({ item }: { item: Application }) => {
        const sc = statusColors(item.status);
        return (
            <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                <View style={styles.cardHeader}>
                    <View style={styles.flex}>
                        <Text style={[styles.enterprise, { color: colors.secondary }]} numberOfLines={1}>
                            {item.offer?.enterprise?.name ?? 'Entreprise'}
                            {item.offer ? ` · ${OFFER_TYPE_LABELS[item.offer.offer_type]}` : ''}
                        </Text>
                        <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={2}>
                            {item.offer?.title ?? `Offre #${item.offer_id}`}
                        </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                        <MaterialIcons name={STATUS_ICONS[item.status]} size={14} color={sc.fg} />
                        <Text style={[styles.statusText, { color: sc.fg }]}>{STATUS_LABELS[item.status]}</Text>
                    </View>
                </View>

                <View style={[styles.cardFooter, { borderTopColor: colors.surfaceContainerLow }]}>
                    <View style={styles.dateRow}>
                        <MaterialIcons name="access-time" size={14} color={colors.outline} />
                        <Text style={[styles.date, { color: colors.outline }]}>
                            {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : ''}
                        </Text>
                    </View>
                    {item.status === 'pending' && (
                        <TouchableOpacity onPress={() => handleWithdraw(item)}>
                            <Text style={[styles.withdraw, { color: colors.error }]}>Retirer</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    };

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
                <View>
                    <Text style={[styles.headerCategory, { color: colors.secondary }]}>Candidature Express</Text>
                    <Text style={[styles.headerTitle, { color: colors.onSurface }]}>Mes candidatures</Text>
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
                    showsVerticalScrollIndicator={false}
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
                            <MaterialIcons name="assignment" size={48} color={colors.outline} />
                            <Text style={[styles.emptyText, { color: colors.outline }]}>
                                Vous n'avez encore postulé à aucune offre.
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
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    enterprise: { fontFamily: 'Inter-Bold', fontSize: 12 },
    title: { fontFamily: 'Poppins-SemiBold', fontSize: 15, lineHeight: 20 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    statusText: { fontFamily: 'Inter-Bold', fontSize: 11 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, marginTop: 12, paddingTop: 10 },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    date: { fontFamily: 'Inter-Regular', fontSize: 12 },
    withdraw: { fontFamily: 'Poppins-SemiBold', fontSize: 13 },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Inter-Regular', fontSize: 14, textAlign: 'center' },
});
