import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { useSharedT } from '@/i18n/sharedStrings';
import { fonts, makeStyles, radii, spacing, useTheme } from '@/theme';

/**
 * A choose-one field that keeps a way out. The list opens in a sheet; "Something else" opens a text box.
 * With no options (the suggestions did not load) it is a plain text box, so nobody is stuck.
 */
export function SuggestSelect({
  label, value, onChange, options, placeholder, typePlaceholder, required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  typePlaceholder?: string;
  required?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { tr } = useSharedT();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const shown = required ? `${label} *` : label;

  if (options.length === 0) {
    return <Input label={shown} value={value} onChangeText={onChange} placeholder={typePlaceholder} />;
  }
  const custom = typing || (value !== '' && !options.includes(value));
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{tr(shown)}</Text>
      <Pressable
        style={styles.field}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${tr(label)}: ${value || tr(placeholder ?? 'Choose one')}`}
      >
        <Text style={[styles.fieldText, !value && styles.placeholder]} numberOfLines={1}>
          {value || tr(placeholder ?? 'Choose one')}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>
      {custom ? (
        <Input value={value} onChangeText={onChange} placeholder={typePlaceholder ?? 'Type it here'} autoFocus={typing && value === ''} />
      ) : null}
      <Sheet visible={open} title={tr(label)} onClose={() => setOpen(false)}>
        {options.map((o) => (
          <Pressable
            key={o}
            style={[styles.row, o === value && styles.rowOn]}
            onPress={() => { setTyping(false); onChange(o); setOpen(false); }}
            accessibilityRole="button"
            accessibilityState={{ selected: o === value }}
          >
            <Text style={styles.rowText}>{o}</Text>
            {o === value ? <Ionicons name="checkmark" size={18} color={colors.link} /> : null}
          </Pressable>
        ))}
        <Pressable
          style={styles.row}
          onPress={() => { setTyping(true); onChange(''); setOpen(false); }}
          accessibilityRole="button"
        >
          <Text style={styles.rowText}>{tr('Something else, I will type it')}</Text>
          <Ionicons name="create-outline" size={18} color={colors.textMuted} />
        </Pressable>
      </Sheet>
    </View>
  );
}

/** A text box with tap-to-use suggestion chips. The text stays editable. */
export function SuggestText({
  label, value, onChange, suggestions, placeholder, required, optional, minHint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
  placeholder?: string;
  required?: boolean;
  optional?: boolean;
  /** A running count under the box, such as "12 / 50 minimum". */
  minHint?: number;
}) {
  const styles = useStyles();
  const { tr } = useSharedT();
  const shown = required ? `${label} *` : optional ? `${label} (optional)` : label;
  return (
    <View style={styles.wrap}>
      {suggestions.length > 0 ? (
        <>
          <Text style={styles.label}>{tr(shown)}</Text>
          <Text style={styles.hint}>{tr('We filled in a suggestion. Tap another to swap it, or edit the text.')}</Text>
          <View style={styles.chips}>
            {suggestions.map((s, i) => {
              const on = value.trim() === s;
              return (
                <Pressable
                  key={s}
                  style={[styles.chip, on && styles.chipOn]}
                  onPress={() => onChange(s)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${tr('Option')} ${i + 1}`}
                  hitSlop={6}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{`${tr('Option')} ${i + 1}`}</Text>
                </Pressable>
              );
            })}
          </View>
          <Input value={value} onChangeText={onChange} placeholder={placeholder} multiline numberOfLines={4} style={styles.multi} />
        </>
      ) : (
        <Input label={shown} value={value} onChangeText={onChange} placeholder={placeholder} multiline numberOfLines={4} style={styles.multi} />
      )}
      {minHint ? <Text style={styles.hint}>{`${value.trim().length} / ${minHint} ${tr('minimum')}`}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { gap: spacing.xs },
  label: { color: c.textSoft, fontSize: 13, fontFamily: fonts.medium },
  hint: { color: c.textMuted, fontSize: 12, fontFamily: fonts.regular },
  field: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm,
    paddingHorizontal: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: c.stroke,
  },
  fieldText: { flex: 1, color: c.text, fontSize: 15, fontFamily: fonts.regular },
  placeholder: { color: c.textMuted },
  row: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm,
    paddingHorizontal: spacing.sm, borderRadius: radii.md,
  },
  rowOn: { backgroundColor: c.surfaceMuted },
  rowText: { flex: 1, color: c.text, fontSize: 15, fontFamily: fonts.regular },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 999, borderWidth: 1, borderColor: c.stroke },
  chipOn: { borderColor: c.link },
  chipText: { color: c.textSoft, fontSize: 13, fontFamily: fonts.semibold },
  chipTextOn: { color: c.link },
  multi: { minHeight: 110, textAlignVertical: 'top' },
}));
