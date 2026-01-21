import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { Icon, IconName } from '@/components/Icon';

export type AlertType = 'info' | 'success' | 'error' | 'warning';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface AlertConfig {
  title: string;
  message: string;
  type?: AlertType;
  buttons?: AlertButton[];
  icon?: IconName;
}

interface AlertModalProps {
  visible: boolean;
  config: AlertConfig | null;
  onClose: () => void;
}

const typeIcons: Record<AlertType, IconName> = {
  info: 'circle-dot',
  success: 'check-circle',
  error: 'x',
  warning: 'zap',
};

const typeColors: Record<AlertType, string> = {
  info: Theme.colors.info,
  success: Theme.colors.success,
  error: Theme.colors.error,
  warning: Theme.colors.warning,
};

export default function AlertModal({ visible, config, onClose }: AlertModalProps) {
  if (!config) return null;

  const { title, message, type = 'info', buttons = [{ text: 'OK', style: 'default' }], icon } = config;
  const alertIcon = icon || typeIcons[type];
  const iconColor = typeColors[type];

  const handleButtonPress = (button: AlertButton) => {
    button.onPress?.();
    onClose();
  };

  // Separate cancel button from action buttons
  const cancelButton = buttons.find(b => b.style === 'cancel');
  const actionButtons = buttons.filter(b => b.style !== 'cancel');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          {/* Icon */}
          <View style={[styles.iconContainer, { borderColor: iconColor }]}>
            <Icon
              name={alertIcon}
              size={28}
              color={iconColor}
              strokeWidth={1.5}
            />
          </View>

          {/* Title */}
          <Text style={styles.title}>{title}</Text>

          {/* Message */}
          <Text style={styles.message}>{message}</Text>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {cancelButton && (
              <Pressable
                style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
                onPress={() => handleButtonPress(cancelButton)}
              >
                <Text style={styles.cancelButtonText}>{cancelButton.text}</Text>
              </Pressable>
            )}

            {actionButtons.map((button, index) => (
              <Pressable
                key={index}
                style={({ pressed }) => [
                  styles.actionButton,
                  button.style === 'destructive' && styles.destructiveButton,
                  pressed && (button.style === 'destructive' ? styles.destructiveButtonPressed : styles.actionButtonPressed),
                ]}
                onPress={() => handleButtonPress(button)}
              >
                <Text style={[
                  styles.actionButtonText,
                  button.style === 'destructive' && styles.destructiveButtonText,
                ]}>
                  {button.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  container: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.xl,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
    borderWidth: 1,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.semibold,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.sm,
  },
  message: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Theme.spacing.xl,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cancelButtonText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.muted,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
  },
  actionButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  actionButtonText: {
    fontFamily: Theme.typography.fontFamily.semibold,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.inverse,
  },
  destructiveButton: {
    backgroundColor: Theme.colors.error,
  },
  destructiveButtonPressed: {
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
  },
  destructiveButtonText: {
    color: '#ffffff',
  },
});
