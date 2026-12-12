import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInputProps,
  useWindowDimensions,
  View,
} from 'react-native';
import { continuousCorners, ElevatedScope, layout, makeStyles, radius, space, useAppTheme } from '../theme';
import { MODAL_ORIENTATIONS, useModalPresence } from './internal/motion';
import { Text } from './Text';
import { TextField } from './TextField';

// ---------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------

interface DialogButtonSpec {
  label: string;
  onPress: () => void;
  emphasized?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

function DialogFrame({
  visible,
  onRequestClose,
  onClosed,
  title,
  message,
  children,
  buttons,
  testID,
}: {
  visible: boolean;
  onRequestClose: () => void;
  onClosed?: () => void;
  title: string;
  message?: string;
  children?: ReactNode;
  buttons: DialogButtonSpec[];
  testID?: string;
}) {
  const presence = useModalPresence(visible, { enterDuration: 200, exitDuration: 150, onClosed });
  return (
    <Modal
      visible={presence.mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={MODAL_ORIENTATIONS}
      onRequestClose={onRequestClose}
      onDismiss={presence.onModalDismiss}
    >
      <ElevatedScope>
        <DialogCard progress={presence.progress} title={title} message={message} buttons={buttons} testID={testID}>
          {children}
        </DialogCard>
      </ElevatedScope>
    </Modal>
  );
}

function DialogCard({
  progress,
  title,
  message,
  children,
  buttons,
  testID,
}: {
  progress: Animated.Value;
  title: string;
  message?: string;
  children?: ReactNode;
  buttons: DialogButtonSpec[];
  testID?: string;
}) {
  const theme = useAppTheme();
  const s = useDialogStyles();
  const { width } = useWindowDimensions();
  const stacked = buttons.length > 2 || buttons.some((b) => b.label.length > 14);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay, opacity: progress }]} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.positioner}>
        <Animated.View
          testID={testID}
          aria-modal
          accessibilityRole="alert"
          style={[
            s.card,
            {
              width: Math.min(layout.dialogWidth, width - space.xxxl * 2),
              opacity: progress,
              transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1.06, 1] }) }],
            },
          ]}
        >
          <View style={s.content}>
            <Text variant="headline" align="center" accessibilityRole="header">
              {title}
            </Text>
            {message ? (
              <Text variant="subhead" color="secondary" align="center" style={s.message}>
                {message}
              </Text>
            ) : null}
            {children}
          </View>
          <View style={[s.buttons, stacked ? s.buttonsStacked : s.buttonsRow]}>
            {buttons.map((b, i) => {
              const color = b.disabled
                ? theme.colors.textTertiary
                : b.destructive
                  ? theme.colors.destructive
                  : theme.colors.accent;
              return (
                <Pressable
                  key={`${i}-${b.label}`}
                  onPress={b.onPress}
                  disabled={b.disabled || b.loading}
                  accessibilityRole="button"
                  accessibilityLabel={b.label}
                  aria-disabled={b.disabled || b.loading}
                  aria-busy={b.loading}
                  style={({ pressed }) => [
                    s.button,
                    !stacked && i > 0 && s.buttonDividerLeft,
                    stacked && i > 0 && s.buttonDividerTop,
                    pressed && s.buttonPressed,
                  ]}
                >
                  {b.loading ? (
                    <ActivityIndicator size="small" color={color} />
                  ) : (
                    <Text
                      variant="body"
                      weight={b.emphasized ? 'semibold' : 'regular'}
                      color="inherit"
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.5}
                      style={{ color }}
                    >
                      {b.label}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const useDialogStyles = makeStyles((t) => ({
  positioner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  card: {
    backgroundColor: t.colors.bgElevated,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...continuousCorners,
  },
  content: {
    paddingTop: space.xl,
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
  },
  message: {
    marginTop: space.xs,
  },
  buttons: {
    borderTopWidth: layout.hairline,
    borderTopColor: t.colors.separator,
  },
  buttonsRow: {
    flexDirection: 'row',
  },
  buttonsStacked: {
    flexDirection: 'column',
  },
  button: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  buttonDividerLeft: {
    borderLeftWidth: layout.hairline,
    borderLeftColor: t.colors.separator,
  },
  buttonDividerTop: {
    borderTopWidth: layout.hairline,
    borderTopColor: t.colors.separator,
  },
  buttonPressed: {
    backgroundColor: t.colors.fillPressed,
  },
  field: {
    marginTop: space.md,
    marginBottom: 0,
  },
}));

// ---------------------------------------------------------------------------
// ConfirmDialog
// ---------------------------------------------------------------------------

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** Default 'OK'. Use a verb: "Delete", "Disconnect". */
  confirmLabel?: string;
  /** Default 'Cancel'. */
  cancelLabel?: string;
  /** Red confirm button, for irreversible actions. */
  destructive?: boolean;
  /** May return a Promise: the button shows a spinner until it settles. You close the dialog. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /** Hide Cancel (acknowledge-only alert). */
  hideCancel?: boolean;
  onClosed?: () => void;
  testID?: string;
}

/** Centred alert asking to confirm an action. Declarative: you own `visible`. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
  hideCancel = false,
  onClosed,
  testID,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (visible) setBusy(false);
  }, [visible]);

  const confirm = () => {
    const result = onConfirm();
    if (result && typeof (result as Promise<void>).then === 'function') {
      setBusy(true);
      (result as Promise<void>).then(
        () => setBusy(false),
        () => setBusy(false)
      );
    }
  };

  const buttons: DialogButtonSpec[] = [];
  if (!hideCancel) buttons.push({ label: cancelLabel, onPress: onCancel, disabled: busy });
  buttons.push({ label: confirmLabel, onPress: confirm, emphasized: true, destructive, loading: busy });

  return (
    <DialogFrame
      visible={visible}
      onRequestClose={() => {
        if (!busy) onCancel();
      }}
      onClosed={onClosed}
      title={title}
      message={message}
      buttons={buttons}
      testID={testID}
    />
  );
}

// ---------------------------------------------------------------------------
// PromptDialog
// ---------------------------------------------------------------------------

export interface PromptDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** Text when the dialog opens (reset on every open). */
  initialValue?: string;
  placeholder?: string;
  /** Default 'OK'. Use a verb: "Create", "Rename". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Return an error message to block submit (shown under the field once the user typed). */
  validate?: (value: string) => string | null | undefined;
  /** Allow an empty value. Default false. */
  allowEmpty?: boolean;
  /** Pre-select the name without its extension ("report" in "report.pdf"). */
  selectBaseName?: boolean;
  secure?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  keyboardType?: KeyboardTypeOptions;
  /** May return a Promise; if it rejects, its message shows under the field and the dialog stays. */
  onSubmit: (value: string) => void | Promise<void>;
  onCancel: () => void;
  onClosed?: () => void;
  testID?: string;
}

function baseNameSelection(value: string) {
  const dot = value.lastIndexOf('.');
  return { start: 0, end: dot > 0 ? dot : value.length };
}

/** Centred dialog with one text field and inline validation. Declarative: you own `visible`. */
export function PromptDialog({
  visible,
  title,
  message,
  initialValue = '',
  placeholder,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  validate,
  allowEmpty = false,
  selectBaseName = false,
  secure = false,
  autoCapitalize = 'none',
  keyboardType,
  onSubmit,
  onCancel,
  onClosed,
  testID,
}: PromptDialogProps) {
  const s = useDialogStyles();
  const [value, setValue] = useState(initialValue);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ start: number; end: number } | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    setValue(initialValue);
    setTouched(false);
    setBusy(false);
    setSubmitError(null);
    setSelection(selectBaseName && initialValue ? baseNameSelection(initialValue) : undefined);
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const validationError = validate?.(value) ?? null;
  const empty = !allowEmpty && value.trim().length === 0;
  const shownError = submitError ?? (touched ? validationError : null);
  const canSubmit = !empty && !validationError && !busy;

  const submit = () => {
    setTouched(true);
    if (!canSubmit) return;
    setSubmitError(null);
    const result = onSubmit(value);
    if (result && typeof (result as Promise<void>).then === 'function') {
      setBusy(true);
      (result as Promise<void>).then(
        () => setBusy(false),
        (err: unknown) => {
          setBusy(false);
          setSubmitError(err instanceof Error && err.message ? err.message : 'Something went wrong. Try again.');
        }
      );
    }
  };

  return (
    <DialogFrame
      visible={visible}
      onRequestClose={() => {
        if (!busy) onCancel();
      }}
      onClosed={onClosed}
      title={title}
      message={message}
      testID={testID}
      buttons={[
        { label: cancelLabel, onPress: onCancel, disabled: busy },
        { label: confirmLabel, onPress: submit, emphasized: true, disabled: !canSubmit && !busy, loading: busy },
      ]}
    >
      <TextField
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setTouched(true);
          setSubmitError(null);
        }}
        placeholder={placeholder}
        accessibilityLabel={title}
        error={shownError}
        secure={secure}
        clearable={!secure}
        autoFocus
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        keyboardType={keyboardType}
        returnKeyType="done"
        onSubmitEditing={submit}
        // Keep focus on Return: a rejected onSubmit shows its error with the keyboard still up.
        blurOnSubmit={false}
        submitBehavior="submit"
        selection={selection}
        onSelectionChange={() => {
          if (selection) setSelection(undefined);
        }}
        style={s.field}
      />
    </DialogFrame>
  );
}

// ---------------------------------------------------------------------------
// Imperative API
// ---------------------------------------------------------------------------

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export type PromptOptions = Omit<PromptDialogProps, 'visible' | 'onSubmit' | 'onCancel' | 'onClosed' | 'testID'>;

export interface AlertOptions {
  title: string;
  message?: string;
  /** Default 'OK'. */
  okLabel?: string;
}

export interface DialogApi {
  /** Resolves true (confirmed) or false, after the dialog has fully closed. */
  confirm(options: ConfirmOptions): Promise<boolean>;
  /** Resolves the entered text, or null if cancelled, after the dialog has fully closed. */
  prompt(options: PromptOptions): Promise<string | null>;
  /** One-button acknowledgement. Prefer a toast or an inline message when possible. */
  alert(options: AlertOptions): Promise<void>;
}

type DialogRequest =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void }
  | { kind: 'alert'; options: AlertOptions; resolve: () => void };

const DialogContext = createContext<DialogApi | null>(null);

const fallbackApi: DialogApi = {
  confirm: async () => {
    if (__DEV__) console.warn('useDialog(): no <UIProvider> mounted, confirm() resolved false.');
    return false;
  },
  prompt: async () => {
    if (__DEV__) console.warn('useDialog(): no <UIProvider> mounted, prompt() resolved null.');
    return null;
  },
  alert: async () => {
    if (__DEV__) console.warn('useDialog(): no <UIProvider> mounted, alert() skipped.');
  },
};

/**
 * `const dialog = useDialog(); if (await dialog.confirm({ … })) …`
 * Requests are queued: one dialog at a time.
 */
export function useDialog(): DialogApi {
  return useContext(DialogContext) ?? fallbackApi;
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const queue = useRef<DialogRequest[]>([]);
  const currentRef = useRef<DialogRequest | null>(null);
  const resultRef = useRef<unknown>(null);
  const [current, setCurrent] = useState<DialogRequest | null>(null);
  const [visible, setVisible] = useState(false);

  const pump = useCallback(() => {
    if (currentRef.current) return;
    const next = queue.current.shift();
    if (!next) return;
    currentRef.current = next;
    resultRef.current = next.kind === 'confirm' ? false : null;
    setCurrent(next);
    setVisible(true);
  }, []);

  const api = useMemo<DialogApi>(
    () => ({
      confirm: (options) =>
        new Promise<boolean>((resolve) => {
          queue.current.push({ kind: 'confirm', options, resolve });
          pump();
        }),
      prompt: (options) =>
        new Promise<string | null>((resolve) => {
          queue.current.push({ kind: 'prompt', options, resolve });
          pump();
        }),
      alert: (options) =>
        new Promise<void>((resolve) => {
          queue.current.push({ kind: 'alert', options, resolve });
          pump();
        }),
    }),
    [pump]
  );

  const finish = (value: unknown) => {
    resultRef.current = value;
    setVisible(false);
  };

  const onClosed = () => {
    const request = currentRef.current;
    currentRef.current = null;
    setCurrent(null);
    if (request) {
      if (request.kind === 'confirm') request.resolve(resultRef.current === true);
      else if (request.kind === 'prompt') request.resolve((resultRef.current as string | null) ?? null);
      else request.resolve();
    }
    pump();
  };

  return (
    <DialogContext.Provider value={api}>
      {children}
      {current?.kind === 'confirm' ? (
        <ConfirmDialog
          {...current.options}
          visible={visible}
          onConfirm={() => finish(true)}
          onCancel={() => finish(false)}
          onClosed={onClosed}
        />
      ) : null}
      {current?.kind === 'alert' ? (
        <ConfirmDialog
          title={current.options.title}
          message={current.options.message}
          confirmLabel={current.options.okLabel ?? 'OK'}
          hideCancel
          visible={visible}
          onConfirm={() => finish(null)}
          onCancel={() => finish(null)}
          onClosed={onClosed}
        />
      ) : null}
      {current?.kind === 'prompt' ? (
        <PromptDialog
          {...current.options}
          visible={visible}
          onSubmit={(value) => finish(value)}
          onCancel={() => finish(null)}
          onClosed={onClosed}
        />
      ) : null}
    </DialogContext.Provider>
  );
}
