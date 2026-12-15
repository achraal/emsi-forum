import React, { useState, useEffect } from 'react';
import {
    View,
    StyleSheet,
    Dimensions,
    Image,
    TouchableOpacity,
    Text,
    DimensionValue,
    SafeAreaView,
    StatusBar
} from 'react-native';
import ImageZoom from 'react-native-image-pan-zoom';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';

import api from '../../services/api';
import { Enterprise, RootStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

// Contournement du bug de typage TypeScript de ImageZoom pour React 18+
const ScalableImageZoom = ImageZoom as unknown as React.ComponentType<any>;

export default function Map2DScreen() {
    const [stands, setStands] = useState<Enterprise[]>([]);
    const [zoomContainerHeight, setZoomContainerHeight] = useState<number>(500);
    const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270

    const navigation = useNavigation<NavigationProp<RootStackParamList>>();
    const { colors, isDark } = useAppTheme();

    useEffect(() => {
        api.get<Enterprise[]>('/api/enterprises/')
            .then(response => {
                const mappedStands = response.data.filter((e: Enterprise) => e.map_pos_x != null && e.map_pos_y != null);
                setStands(mappedStands);
            })
            .catch(err => console.log("Erreur de chargement des stands :", err));
    }, []);

    const toggleRotation = () => {
        setRotation((prev) => (prev + 90) % 360);
    };

    // La boîte garde le ratio de l'image (876x744) : les % restent exacts sur tous les écrans.
    // On pivote toute la boîte (image + points), donc aucun recalcul de coordonnées.
    const turned = rotation % 180 !== 0;
    const scale = Math.min(width / (turned ? 744 : 876), zoomContainerHeight / (turned ? 876 : 744));
    const box = { width: 876 * scale, height: 744 * scale, transform: [{ rotate: `${rotation}deg` }] };

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
            <StatusBar
                barStyle={isDark ? "light-content" : "dark-content"}
                backgroundColor={colors.surface}
            />

            {/* Header Fixe */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.surfaceContainerHighest }]}>
                <View style={styles.headerTitleCol}>
                    <Text style={[styles.headerCategory, { color: colors.secondary }]}>
                        Forum Entreprises EMSI
                    </Text>
                    <Text style={[styles.headerTitle, { color: colors.onSurface }]}>
                        Plan Interactif 2D
                    </Text>
                </View>
                <TouchableOpacity
                    style={[styles.rotateButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                    onPress={toggleRotation}
                    activeOpacity={0.8}
                >
                    <MaterialIcons name="rotate-right" size={18} color={colors.onPrimary} />
                    <Text style={[styles.rotateButtonText, { color: colors.onPrimary }]}>
                        Pivoter ({rotation}°)
                    </Text>
                </TouchableOpacity>
            </View>

            <View
                style={[styles.container, { backgroundColor: colors.surface }]}
                onLayout={(event) => {
                    const { height } = event.nativeEvent.layout;
                    if (height > 0) {
                        setZoomContainerHeight(height);
                    }
                }}
            >
                <ScalableImageZoom
                    cropWidth={width}
                    cropHeight={zoomContainerHeight}
                    imageWidth={width}
                    imageHeight={zoomContainerHeight}
                    minScale={1}
                    maxScale={4}
                >
                    <View style={[styles.mapContainer, { width, height: zoomContainerHeight }]}>
                        <View style={box}>
                            <Image source={require('../../../assets/map.jpeg')} style={styles.mapImage} />
                            {stands.map((stand) => (
                                <TouchableOpacity
                                    key={stand.id}
                                    accessibilityLabel={stand.name}
                                    style={[styles.marker, {
                                        left: `${Number(stand.map_pos_x)}%` as DimensionValue,
                                        top: `${Number(stand.map_pos_y)}%` as DimensionValue,
                                    }]}
                                    onPress={() => navigation.navigate('EnterpriseDetail', { enterprise: stand })}
                                >
                                    <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </ScalableImageZoom>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
    },

    /* Header Fixe */
    header: {
        height: 64,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
    },
    headerTitleCol: {
        justifyContent: 'center',
    },
    headerCategory: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    headerTitle: {
        fontFamily: 'Syne-Bold',
        fontSize: 17,
    },

    /* Rotation CTA Header */
    rotateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 9999,
        gap: 6,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    rotateButtonText: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 12,
    },

    /* Map & Markers */
    mapContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    mapImage: {
        width: '100%',
        height: '100%',
    },
    marker: {
        position: 'absolute',
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateX: -12 }, { translateY: -12 }],
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#fff',
    },
});
