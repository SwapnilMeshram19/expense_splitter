import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardToolbar } from 'react-native-keyboard-controller';

import { runCommand } from '@/data/hooks';
import { appContext } from '@/db/appContext';
import { getSetting, SELF_NAME_KEY, setSetting } from '@/db/repositories/profile';
import { type CurrencyCode } from '@/domain/currency';
import { MAX_NAME_LENGTH } from '@/domain/names';
import { describeGroupError } from '@/features/groups/messages';
import { TermsCheck } from '@/features/legal/TermsCheck';
import { TERMS_ERROR } from '@/features/legal/terms';
import { acceptTerms, termsAccepted } from '@/features/legal/termsAcceptance';
import { getMyPayDetails } from '@/features/payments/myPayDetails';
import { newId } from '@/lib/newId';
import { useRowId } from '@/lib/useRowId';
import { getRegionPreference } from '@/features/region/regionPreference';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { CurrencyPicker } from '@/ui/CurrencyPicker';
import { FieldLabel, Input } from '@/ui/Field';
import { Icon } from '@/ui/Icon';
import { useTheme } from '@/ui/theme';

interface PersonField {
  key: number;
  name: string;
}

export default function NewGroupScreen() {
  const theme = useTheme();
  const nextKey = useRef(1);
  const [groupName, setGroupName] = useState('');
  const [selfName, setSelfName] = useState(() => getSetting(appContext, SELF_NAME_KEY) ?? '');
  const [people, setPeople] = useState<PersonField[]>([{ key: 0, name: '' }]);
  // Home currency (from the phone or Account): a US visitor's trip to India starts in USD.
  const [homeCurrency] = useState(() => getRegionPreference().homeCurrency);
  const [currency, setCurrency] = useState<CurrencyCode>(homeCurrency);
  const [error, setError] = useState<string | null>(null);

  const updatePerson = (key: number, name: string) =>
    setPeople((list) => list.map((p) => (p.key === key ? { ...p, name } : p)));
  const removePerson = (key: number) => setPeople((list) => list.filter((p) => p.key !== key));
  const addPerson = () => setPeople((list) => [...list, { key: nextKey.current++, name: '' }]);

  // Read once: the tick stays on screen until the group is done, even after it's saved.
  const [askTerms] = useState(() => !termsAccepted());
  const [agreed, setAgreed] = useState(false);

  const [saving, setSaving] = useState(false);
  const groupRow = useRowId();
  const meRow = useRowId();
  const submit = async () => {
    if (saving) return;
    if (askTerms) {
      if (!agreed) {
        setError(TERMS_ERROR);
        return;
      }
      acceptTerms();
    }
    const groupId = groupRow.get();
    // Your saved payment details (Account) go into the new group, so friends can pay you back.
    const mine = getMyPayDetails(appContext);
    setSaving(true);
    const result = await runCommand('group.create', {
      id: groupId,
      name: groupName,
      myMemberId: meRow.get(),
      myName: selfName,
      members: people.filter((p) => p.name.trim() !== '').map((p) => ({ id: newId(), name: p.name })),
      currency,
      myUpiVpa: mine?.vpa ?? null,
      myPayMethods: mine?.methods ?? [],
    });
    setSaving(false);
    if (!result.ok) {
      setError(describeGroupError(result.error));
      return;
    }
    setSetting(appContext, SELF_NAME_KEY, selfName.trim());
    router.replace({ pathname: '/groups/[groupId]', params: { groupId } });
  };

  return (
    <>
      <Stack.Screen options={{ title: 'New group' }} />
      <KeyboardAwareScrollView
        bottomOffset={62}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <FieldLabel>Group name</FieldLabel>
        <Input
          value={groupName}
          onChangeText={setGroupName}
          placeholder="e.g. Trip, Flatmates, Office lunch"
          maxLength={MAX_NAME_LENGTH}
          accessibilityLabel="Group name"
          autoFocus
        />

        <FieldLabel>Currency</FieldLabel>
        <CurrencyPicker
          label="Group currency"
          value={currency}
          onChange={setCurrency}
          pinned={[getRegionPreference().homeCurrency]}
        />
        <AppText variant="caption" color={theme.muted}>
          {currency === 'INR'
            ? 'UPI settle-up included.'
            : homeCurrency === 'INR'
              ? 'Trip abroad with Indian friends? Keep ₹ and add foreign bills as you go.'
              : 'Bills in other currencies are converted when you add them.'}
        </AppText>
        {currency !== 'INR' && homeCurrency === 'INR' ? (
          <Button
            label="Use ₹ INR instead"
            icon="rupee"
            size="sm"
            variant="soft"
            onPress={() => setCurrency('INR')}
            style={styles.inlineAction}
          />
        ) : null}

        <FieldLabel>Your name</FieldLabel>
        <Input
          value={selfName}
          onChangeText={setSelfName}
          placeholder="How others see you"
          maxLength={MAX_NAME_LENGTH}
          accessibilityLabel="Your name"
        />

        <FieldLabel>People</FieldLabel>
        {people.map((person, index) => (
          <View key={person.key} style={styles.personRow}>
            <Input
              value={person.name}
              onChangeText={(name) => updatePerson(person.key, name)}
              placeholder="Name"
              maxLength={MAX_NAME_LENGTH}
              accessibilityLabel={`Person ${index + 1} name`}
              style={styles.personInput}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove person"
              onPress={() => removePerson(person.key)}
              style={styles.removeButton}
            >
              <Icon name="close" color={theme.muted} size={20} />
            </Pressable>
          </View>
        ))}
        <Button label="Add person" icon="personAdd" variant="soft" onPress={addPerson} style={styles.addPerson} />
        <AppText variant="caption" color={theme.muted}>
          They don’t need the app. Invite them later.
        </AppText>

        {askTerms ? (
          <TermsCheck
            checked={agreed}
            onChange={(value) => {
              setAgreed(value);
              setError(null);
            }}
          />
        ) : null}

        {error ? (
          <AppText variant="label" color={theme.negative} accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}

        <Button label="Create group" icon="check" size="lg" onPress={() => void submit()} busy={saving} style={styles.submit} />
      </KeyboardAwareScrollView>
      <KeyboardToolbar />
    </>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 8, paddingBottom: 48 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  personInput: { flex: 1 },
  removeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  addPerson: { alignSelf: 'flex-start', marginTop: 4 },
  inlineAction: { alignSelf: 'flex-start' },
  submit: { marginTop: 20 },
});
