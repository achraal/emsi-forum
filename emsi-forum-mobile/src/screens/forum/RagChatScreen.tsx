import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useAppTheme } from '../../context/ThemeContext';
import { streamRagQuestion } from '../../services/ragApi';

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  imageUri?: string;
  durationMs?: number;
}

const SUGGESTIONS = [
  { icon: 'school' as const, text: "Quelles sont les 6 filières d'ingénieur ?" },
  { icon: 'badge' as const, text: "Qui est le Directeur Général de l'EMSI ?" },
  { icon: 'hub' as const, text: "Programme et débouchés de l'option IIR" },
  { icon: 'location-city' as const, text: "Quels sont les campus de l'EMSI au Maroc ?" },
];

function renderInlineSegments(text: string, colors: any) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <Text
          key={idx}
          style={{ fontFamily: 'Inter-Bold', color: colors.onSurface }}
        >
          {token.slice(2, -2)}
        </Text>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <Text
          key={idx}
          style={{
            fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
            fontSize: 12.5,
            backgroundColor: colors.surfaceContainer,
            color: colors.primary,
          }}
        >
          {` ${token.slice(1, -1)} `}
        </Text>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <Text key={idx} style={{ fontStyle: 'italic' }}>
          {token.slice(1, -1)}
        </Text>
      );
    }
    return <Text key={idx}>{token}</Text>;
  });
}

function MarkdownContent({ content, colors }: { content: string; colors: any }) {
  const lines = content.split('\n');

  return (
    <View style={{ gap: 6 }}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <View key={index} style={{ height: 4 }} />;

        // Titres ### / ## / #
        const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
        if (headingMatch) {
          const level = headingMatch[1].length;
          return (
            <Text
              key={index}
              selectable
              style={{
                fontFamily: level === 1 ? 'Syne-Bold' : 'Poppins-SemiBold',
                fontSize: level === 1 ? 16 : level === 2 ? 15 : 14,
                color: colors.onSurface,
                marginTop: 4,
              }}
            >
              {renderInlineSegments(headingMatch[2], colors)}
            </Text>
          );
        }

        // Listes à puces (- ou *)
        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View
              key={index}
              style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 4 }}
            >
              <Text
                style={{
                  color: colors.primary,
                  fontFamily: 'Inter-Bold',
                  fontSize: 14,
                  marginRight: 8,
                  lineHeight: 20,
                }}
              >
                •
              </Text>
              <Text
                selectable
                style={{
                  flex: 1,
                  fontFamily: 'Inter-Regular',
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: colors.onSurface,
                }}
              >
                {renderInlineSegments(bulletMatch[1], colors)}
              </Text>
            </View>
          );
        }

        // Listes numérotées (1. , 2. ...)
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <View
              key={index}
              style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 4 }}
            >
              <Text
                style={{
                  color: colors.primary,
                  fontFamily: 'Inter-Bold',
                  fontSize: 13.5,
                  marginRight: 6,
                  lineHeight: 20,
                }}
              >
                {numMatch[1]}
              </Text>
              <Text
                selectable
                style={{
                  flex: 1,
                  fontFamily: 'Inter-Regular',
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: colors.onSurface,
                }}
              >
                {renderInlineSegments(numMatch[2], colors)}
              </Text>
            </View>
          );
        }

        // Paragraphe standard
        return (
          <Text
            key={index}
            selectable
            style={{
              fontFamily: 'Inter-Regular',
              fontSize: 13.5,
              lineHeight: 20,
              color: colors.onSurface,
            }}
          >
            {renderInlineSegments(line, colors)}
          </Text>
        );
      })}
    </View>
  );
}

export default function RagChatScreen() {
  const navigation = useNavigation();
  const { colors, isDark } = useAppTheme();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ uri: string; base64: string } | null>(null);
  const [showBrochuresModal, setShowBrochuresModal] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption: string } | null>(null);

  const abortRef = useRef<(() => void) | null>(null);

  const formatTime = (date: Date) =>
    `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

  const formatDuration = (ms: number) => {
    const secs = ms / 1000;
    if (secs < 60) return `${secs.toFixed(1)}s`;
    return `${Math.floor(secs / 60)}m ${Math.floor(secs % 60)}s`;
  };

  const extractImageUrl = (md: string): string | null => {
    const match = md.match(/!\[[^\]]*\]\(([^)]+)\)/);
    return match ? match[1].trim() : null;
  };

  const stripImageMarkdown = (md: string): string =>
    md.replace(/\n*!\[[^\]]*\]\(([^)]+)\)\n*/g, '\n').trim();

  const extractCitations = (text: string): string[] => {
    const matches = text.match(/([A-Za-z0-9_-]+\.pdf(?:\s*p\.\s*\d+(?:[,\-]\d+)*)?)/gi) || [];
    return Array.from(new Set(matches.map((m) => m.trim())));
  };

  const pickImage = async () => {
    if (isLoading) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]?.base64) {
      setSelectedImage({
        uri: result.assets[0].uri,
        base64: result.assets[0].base64,
      });
    }
  };

  const stopGeneration = () => {
    abortRef.current?.();
    abortRef.current = null;
    setIsLoading(false);
    setMessages((prev) => {
      if (prev.length === 0 || prev[0].isUser) return prev;
      const updated = [...prev];
      if (!updated[0].text.trim()) {
        updated[0] = { ...updated[0], text: 'Génération interrompue.' };
      }
      return updated;
    });
  };

  const sendMessage = (preset?: string) => {
    const text = (preset ?? inputText).trim();
    const img = selectedImage;
    if ((!text && !img) || isLoading) return;

    const now = new Date();
    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      text,
      isUser: true,
      timestamp: now,
      imageUri: img?.uri,
    };
    const botMsg: ChatMessage = {
      id: `${Date.now()}-a`,
      text: '',
      isUser: false,
      timestamp: now,
    };

    setMessages((prev) => [botMsg, userMsg, ...prev]);
    setInputText('');
    setSelectedImage(null);
    setIsLoading(true);

    abortRef.current = streamRagQuestion({
      question: text,
      imageBase64: img?.base64 ?? null,
      onChunk: (fullText) => {
        setMessages((prev) => {
          const updated = [...prev];
          if (updated[0] && !updated[0].isUser) {
            updated[0] = { ...updated[0], text: fullText };
          }
          return updated;
        });
      },
      onDone: (durationMs) => {
        setMessages((prev) => {
          const updated = [...prev];
          if (updated[0] && !updated[0].isUser) {
            updated[0] = { ...updated[0], durationMs };
          }
          return updated;
        });
        setIsLoading(false);
        abortRef.current = null;
      },
      onError: (errMsg, durationMs) => {
        setMessages((prev) => {
          const updated = [...prev];
          if (updated[0] && !updated[0].isUser) {
            updated[0] = { ...updated[0], text: errMsg, durationMs };
          }
          return updated;
        });
        setIsLoading(false);
        abortRef.current = null;
      },
    });
  };

  const confirmClear = () => {
    if (isLoading || messages.length === 0) return;
    Alert.alert(
      "Supprimer l'historique ?",
      'Tous les messages de cette conversation seront effacés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            setMessages([]);
            setSelectedImage(null);
          },
        },
      ]
    );
  };

  const copyText = async (raw: string) => {
    const clean = stripImageMarkdown(raw);
    if (!clean) return;
    await Clipboard.setStringAsync(clean);
    Alert.alert('Copié', 'Réponse copiée dans le presse-papiers.');
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    if (item.isUser) {
      return (
        <View style={styles.userWrapper}>
          <View style={[styles.userBubble, { backgroundColor: colors.primary }]}>
            {item.imageUri && (
              <Image source={{ uri: item.imageUri }} style={styles.userAttachedImg} />
            )}
            {!!item.text && (
              <Text style={[styles.userText, { color: colors.onPrimary }]}>
                {item.text}
              </Text>
            )}
          </View>
          <View style={styles.userMeta}>
            <Text style={[styles.metaText, { color: colors.onSurfaceVariant }]}>
              {formatTime(item.timestamp)}
            </Text>
            <MaterialIcons
              name="done-all"
              size={14}
              color={colors.primary}
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>
      );
    }

    const isStreamingCurrent = index === 0 && isLoading;
    const imageUrl = isStreamingCurrent ? null : extractImageUrl(item.text);
    const displayText = isStreamingCurrent ? item.text : stripImageMarkdown(item.text);
    const citations = isStreamingCurrent ? [] : extractCitations(displayText);

    return (
      <View style={styles.botRow}>
        <View style={[styles.botAvatar, { backgroundColor: colors.primary }]}>
          <MaterialIcons name="auto-awesome" size={16} color={colors.onPrimary} />
        </View>

        <View
          style={[
            styles.botCard,
            {
              backgroundColor: colors.surfaceContainerLowest,
              borderColor: colors.surfaceContainerHighest,
            },
          ]}
        >
          {/* En-tête de la carte */}
          <View style={styles.botHeader}>
            {isStreamingCurrent ? (
              <View style={styles.streamingRow}>
                <View style={[styles.pulseDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.streamingLabel, { color: colors.primary }]}>
                  GÉNÉRATION EN DIRECT...
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.botTitle, { color: colors.onSurface }]}>
                  EMSI Assistant
                </Text>
                <View
                  style={[
                    styles.verifiedBadge,
                    { backgroundColor: colors.secondaryContainer },
                  ]}
                >
                  <Text
                    style={[
                      styles.verifiedText,
                      { color: colors.onSecondaryContainer },
                    ]}
                  >
                    RAG Vérifié
                  </Text>
                </View>
                <View style={{ flex: 1 }} />
                {!!displayText && (
                  <TouchableOpacity
                    onPress={() => copyText(displayText)}
                    style={styles.copyBtn}
                    activeOpacity={0.7}
                  >
                    <MaterialIcons
                      name="content-copy"
                      size={16}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          <View
            style={[
              styles.divider,
              { backgroundColor: colors.surfaceContainerHighest },
            ]}
          />

          {/* Corps de la réponse */}
          {isStreamingCurrent ? (
            <Text
              style={[styles.botBody, { color: colors.onSurface }]}
              selectable
            >
              {displayText
                ? `${displayText} ▋`
                : 'Recherche vectorielle dans les brochures EMSI... ▋'}
            </Text>
          ) : (
            <MarkdownContent content={displayText} colors={colors} />
          )}

          {/* Aperçu visuel extrait de Qdrant */}
          {!!imageUrl && (
            <TouchableOpacity
              style={[
                styles.extractedCard,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.surfaceContainerHighest,
                },
              ]}
              onPress={() =>
                setLightboxImage({
                  url: imageUrl,
                  caption: citations[0] || 'Extrait Brochure EMSI',
                })
              }
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: imageUrl }}
                style={styles.extractedImg}
                resizeMode="cover"
              />
              <View
                style={[
                  styles.extractedFooter,
                  { backgroundColor: colors.surfaceContainer },
                ]}
              >
                <MaterialIcons name="fullscreen" size={16} color={colors.primary} />
                <Text
                  style={[styles.extractedLabel, { color: colors.onSurface }]}
                >
                  Agrandir le visuel documentaire
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Pied de carte : Citations PDF + Horodatage */}
          {!isStreamingCurrent && (
            <>
              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.surfaceContainerHighest },
                ]}
              />
              {citations.length > 0 && (
                <View style={styles.citationsRow}>
                  {citations.map((src) => (
                    <View
                      key={src}
                      style={[
                        styles.citationPill,
                        { backgroundColor: colors.secondaryContainer },
                      ]}
                    >
                      <MaterialIcons
                        name="verified"
                        size={12}
                        color={colors.primary}
                      />
                      <Text
                        style={[
                          styles.citationText,
                          { color: colors.onSecondaryContainer },
                        ]}
                      >
                        {src}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.footerRow}>
                <Text
                  style={[styles.metaText, { color: colors.onSurfaceVariant }]}
                >
                  {item.durationMs
                    ? `${formatTime(item.timestamp)} • ${formatDuration(item.durationMs)}`
                    : formatTime(item.timestamp)}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
      />

      {/* Header identique à HomeScreen */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.surfaceContainerHighest,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.iconButton}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="arrow-back" size={22} color={colors.onSurface} />
          </TouchableOpacity>

          <View
            style={[
              styles.headerIconBox,
              { backgroundColor: colors.secondaryContainer },
            ]}
          >
            <MaterialIcons name="auto-awesome" size={20} color={colors.primary} />
          </View>

          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerCategory, { color: colors.secondary }]}>
              Intelligence Multimodale
            </Text>
            <Text style={[styles.headerTitle, { color: colors.onSurface }]}>
              EMSI Assistant
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.iconButton}
            activeOpacity={0.7}
            onPress={() => setShowBrochuresModal(true)}
          >
            <MaterialIcons
              name="menu-book"
              size={21}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>

          {messages.length > 0 && (
            <TouchableOpacity
              style={styles.iconButton}
              activeOpacity={0.7}
              onPress={confirmClear}
            >
              <MaterialIcons
                name="delete-outline"
                size={21}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {messages.length === 0 ? (
          <ScrollView
            contentContainerStyle={styles.welcomeContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Strip statut vectoriel */}
            <View style={styles.statusStrip}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                <MaterialIcons name="hub" size={16} color={colors.primary} />
                <Text
                  style={[styles.statusBadgeText, { color: colors.onSurface }]}
                >
                  Base Vectorielle Qdrant
                </Text>
              </View>

              <View
                style={[
                  styles.onlineBadge,
                  { backgroundColor: colors.secondaryContainer },
                ]}
              >
                <View
                  style={[styles.pulseDot, { backgroundColor: colors.primary }]}
                />
                <Text
                  style={[
                    styles.onlineBadgeText,
                    { color: colors.onSecondaryContainer },
                  ]}
                >
                  RAG Actif
                </Text>
              </View>
            </View>

            {/* Carte d'accueil style HeroCard */}
            <View
              style={[
                styles.heroCard,
                { backgroundColor: colors.surfaceContainerLowest },
              ]}
            >
              <View style={styles.heroHeaderRow}>
                <View
                  style={[styles.liveTag, { backgroundColor: colors.primary }]}
                >
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: colors.onPrimary },
                    ]}
                  />
                  <Text
                    style={[
                      styles.liveTagText,
                      { color: colors.onPrimary },
                    ]}
                  >
                    TEXTE & VISION
                  </Text>
                </View>

                <View style={styles.scheduleRow}>
                  <MaterialIcons
                    name="verified"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.scheduleText,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    Brochures Certifiées
                  </Text>
                </View>
              </View>

              <View style={styles.heroBody}>
                <Text style={[styles.heroTitle, { color: colors.onSurface }]}>
                  VOTRE GUIDE{' '}
                  <Text
                    style={[
                      styles.heroTitleHighlight,
                      { color: colors.primary },
                    ]}
                  >
                    EMSI
                  </Text>{' '}
                  2026
                </Text>
                <Text
                  style={[
                    styles.heroSubtitle,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Interrogez l'assistant sur les 6 filières d'ingénieur, les 19 campus ou joignez une photo/schéma pour identification.
                </Text>
              </View>

              <View
                style={[
                  styles.divider,
                  { backgroundColor: colors.surfaceContainerHighest },
                ]}
              />

              <View style={styles.sectionHeaderRow}>
                <View style={styles.titleWithIcon}>
                  <MaterialIcons name="bolt" size={18} color={colors.primary} />
                  <Text
                    style={[styles.sectionTitle, { color: colors.onSurface }]}
                  >
                    Suggestions Rapides
                  </Text>
                </View>
                <Text
                  style={[
                    styles.sectionCategory,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Prompts
                </Text>
              </View>

              <View style={styles.suggestionsList}>
                {SUGGESTIONS.map((item) => (
                  <TouchableOpacity
                    key={item.text}
                    style={[
                      styles.suggestionCard,
                      {
                        backgroundColor: colors.surfaceContainerLow,
                        borderColor: colors.surfaceContainerHighest,
                      },
                    ]}
                    onPress={() => sendMessage(item.text)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.suggestionIconBox,
                        { backgroundColor: colors.surfaceContainer },
                      ]}
                    >
                      <MaterialIcons
                        name={item.icon}
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.suggestionText,
                        { color: colors.onSurface },
                      ]}
                    >
                      {item.text}
                    </Text>
                    <MaterialIcons
                      name="arrow-forward"
                      size={16}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        ) : (
          <FlatList
            data={messages}
            inverted
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.chatListContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Barre de saisie multimodale */}
        <View
          style={[
            styles.inputDock,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.surfaceContainerHighest,
            },
          ]}
        >
          {selectedImage && (
            <View
              style={[
                styles.previewBanner,
                {
                  backgroundColor: colors.surfaceContainerLowest,
                  borderColor: colors.surfaceContainerHighest,
                },
              ]}
            >
              <Image
                source={{ uri: selectedImage.uri }}
                style={styles.previewThumb}
              />
              <View style={styles.previewInfo}>
                <Text
                  style={[styles.previewTitle, { color: colors.onSurface }]}
                >
                  Image prête pour recherche CLIP
                </Text>
                <Text
                  style={[
                    styles.previewSub,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  Ajoutez une question ou envoyez directement
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedImage(null)}>
                <MaterialIcons
                  name="close"
                  size={20}
                  color={colors.onSurfaceVariant}
                />
              </TouchableOpacity>
            </View>
          )}

          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: colors.surfaceContainerLowest,
                borderColor: colors.surfaceContainerHighest,
              },
            ]}
          >
            <TouchableOpacity
              onPress={pickImage}
              disabled={isLoading}
              style={[
                styles.attachBtn,
                { backgroundColor: colors.surfaceContainerLow },
              ]}
              activeOpacity={0.75}
            >
              <MaterialIcons
                name="add-a-photo"
                size={20}
                color={colors.primary}
              />
            </TouchableOpacity>

            <TextInput
              style={[styles.textInput, { color: colors.onSurface }]}
              placeholder="Posez une question ou envoyez une photo..."
              placeholderTextColor={colors.onSurfaceVariant}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => !isLoading && sendMessage()}
            />

            <TouchableOpacity
              style={[
                styles.sendBtn,
                {
                  backgroundColor: isLoading
                    ? colors.tertiary
                    : colors.primary,
                },
              ]}
              onPress={isLoading ? stopGeneration : () => sendMessage()}
              activeOpacity={0.8}
            >
              <MaterialIcons
                name={isLoading ? 'stop' : 'arrow-upward'}
                size={20}
                color={colors.onPrimary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Modale Brochures Indexées (style identique à QR Modal de HomeScreen) */}
      <Modal
        visible={showBrochuresModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBrochuresModal(false)}
      >
        <TouchableOpacity
          style={[styles.modalOverlay, { backgroundColor: colors.inverseSurface }]}
          activeOpacity={1}
          onPress={() => setShowBrochuresModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalContentCard,
              { backgroundColor: colors.surfaceContainerLowest },
            ]}
          >
            <View
              style={[
                styles.modalHeaderBox,
                { backgroundColor: colors.primary },
              ]}
            >
              <TouchableOpacity
                style={styles.modalCloseIconBtn}
                onPress={() => setShowBrochuresModal(false)}
              >
                <MaterialIcons
                  name="close"
                  size={18}
                  color={colors.onPrimary}
                />
              </TouchableOpacity>
              <Text style={styles.modalPassTag}>INDEX DOCUMENTAIRE</Text>
              <Text
                style={[styles.modalOwnerName, { color: colors.onPrimary }]}
              >
                Base Vectorielle Qdrant
              </Text>
              <Text
                style={[
                  styles.modalOwnerSubtitle,
                  { color: colors.onPrimary },
                ]}
              >
                Embeddings bge-m3 & CLIP ViT-B-32
              </Text>
            </View>

            <View style={styles.modalBody}>
              {[
                {
                  title: 'Brochure Officielle EMSI',
                  sub: 'Filières d’ingénieur, 19 campus, admissions & gouvernance',
                },
                {
                  title: 'Option IIR (Informatique & Réseaux)',
                  sub: 'Programme S8-S10, Cloud, IA, Cybersécurité & débouchés',
                },
              ].map((doc) => (
                <View
                  key={doc.title}
                  style={[
                    styles.docTile,
                    {
                      backgroundColor: colors.surfaceContainerLow,
                      borderColor: colors.surfaceContainerHighest,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.docIconBox,
                      { backgroundColor: colors.secondaryContainer },
                    ]}
                  >
                    <MaterialIcons
                      name="picture-as-pdf"
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.docInfo}>
                    <Text
                      style={[styles.docTitle, { color: colors.onSurface }]}
                    >
                      {doc.title}
                    </Text>
                    <Text
                      style={[
                        styles.docSub,
                        { color: colors.onSurfaceVariant },
                      ]}
                    >
                      {doc.sub}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Lightbox Image Documentaire */}
      <Modal
        visible={!!lightboxImage}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxImage(null)}
      >
        <View style={styles.lightboxOverlay}>
          <View style={styles.lightboxHeader}>
            <Text style={styles.lightboxTitle}>{lightboxImage?.caption}</Text>
            <TouchableOpacity
              onPress={() => setLightboxImage(null)}
              style={styles.modalCloseIconBtn}
            >
              <MaterialIcons name="close" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
          {lightboxImage && (
            <Image
              source={{ uri: lightboxImage.url }}
              style={styles.lightboxImg}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexContainer: {
    flex: 1,
  },
  header: {
    height: 64,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 14,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    gap: 6,
  },
  statusBadgeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    gap: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  onlineBadgeText: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
  },
  heroCard: {
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 9999,
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveTagText: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scheduleText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
  },
  heroBody: {
    gap: 4,
  },
  heroTitle: {
    fontFamily: 'Syne-Bold',
    fontSize: 21,
    lineHeight: 27,
  },
  heroTitleHighlight: {
    fontFamily: 'Syne-ExtraBold',
  },
  heroSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: 'Syne-Bold',
    fontSize: 15,
  },
  sectionCategory: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  suggestionsList: {
    gap: 8,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  suggestionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionText: {
    flex: 1,
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
  },
  chatListContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  userWrapper: {
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  userBubble: {
    maxWidth: '84%',
    padding: 14,
    borderRadius: 16,
    borderTopRightRadius: 4,
  },
  userAttachedImg: {
    width: 210,
    height: 140,
    borderRadius: 12,
    marginBottom: 8,
  },
  userText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
  },
  botRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 10,
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  botCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
    gap: 8,
  },
  botHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streamingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streamingLabel: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    letterSpacing: 0.4,
  },
  botTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
  },
  verifiedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  verifiedText: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
  },
  copyBtn: {
    padding: 4,
  },
  botBody: {
    fontFamily: 'Inter-Regular',
    fontSize: 13.5,
    lineHeight: 20,
  },
  extractedCard: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  extractedImg: {
    width: '100%',
    height: 160,
  },
  extractedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  extractedLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11.5,
  },
  citationsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  citationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
    gap: 4,
  },
  citationText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  engineTag: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
  },
  inputDock: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  previewThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  previewInfo: {
    flex: 1,
  },
  previewTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  previewSub: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
  },
  attachBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 13.5,
    paddingHorizontal: 6,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 16,
  },
  modalContentCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 10,
  },
  modalHeaderBox: {
    padding: 16,
    position: 'relative',
  },
  modalCloseIconBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalPassTag: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    color: '#8afaa4',
    textTransform: 'uppercase',
  },
  modalOwnerName: {
    fontFamily: 'Syne-Bold',
    fontSize: 17,
    marginTop: 4,
  },
  modalOwnerSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    opacity: 0.85,
  },
  modalBody: {
    padding: 16,
    gap: 10,
  },
  docTile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  docIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  docInfo: {
    flex: 1,
  },
  docTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
  },
  docSub: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    marginTop: 2,
  },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
  },
  lightboxHeader: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  lightboxTitle: {
    fontFamily: 'Poppins-SemiBold',
    color: '#FFF',
    fontSize: 14,
    flex: 1,
    marginRight: 44,
  },
  lightboxImg: {
    width: '100%',
    height: '75%',
  },
});