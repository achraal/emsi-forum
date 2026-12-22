import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Alert.alert multiplateforme.
 * Sur le web, react-native-web n'implémente pas Alert.alert (aucune boîte ne s'affiche) :
 * on utilise alors window.alert / window.confirm du navigateur.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== 'web') {
        Alert.alert(title, message, buttons);
        return;
    }

    const text = message ? `${title}\n\n${message}` : title;
    const cancel = buttons?.find(b => b.style === 'cancel');
    const actions = (buttons || []).filter(b => b.style !== 'cancel');

    if (cancel && actions.length > 0) {
        // Confirmation : OK => première action, Annuler => bouton cancel
        if (window.confirm(text)) {
            actions[0].onPress?.();
        } else {
            cancel.onPress?.();
        }
        return;
    }

    window.alert(text);
    actions[0]?.onPress?.();
}
