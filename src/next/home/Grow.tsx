/** What a photographer aims for, and how the page grows: rings that close, never a line that fills. Goals and referrals are the server's own. */
import { useCallback, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { env } from '@/config/env';
import { GoalForm } from '@/features/photographer/GoalsSection';
import { listPlans, periodLabel, type Plan } from '@/features/photographer/plans';
import { photographerProfileUrl } from '@/features/photographer/profileLink';
import { MilestoneCongratsSheet, useMilestoneCongrats } from '@/features/referral/MilestoneCongratsSheet';
import { cardModel, chipText } from '@/features/referral/milestoneModel';
import { useMilestoneCopy, useReferralStats, useReferralStrings } from '@/features/referral/referral';
import { fillCopy } from '@/features/referral/referralCopy';
import { ReferralSheet } from '@/features/referral/ReferralSheet';
import { ReferredChecklistCard } from '@/features/referral/ReferredChecklistCard';
import { ShareMenuSheet } from '@/features/referral/ShareMenuSheet';
import { useAsync } from '@/hooks/useAsync';
import { useSharedT } from '@/i18n/sharedStrings';
import { formatPrice } from '@/utils/format';
import { Btn, feel, Missing, Shape, T, useLook } from '../kit';
import { Ring } from '../things';
import { Head, Part, useGo } from './parts';
import { useHomeWords } from './words';

export function Goals({ rating, seen }: { rating: number | null; /** Money is uncovered. */ seen: boolean }) {
  const l = useLook(), w = useHomeWords(), { tr } = useSharedT(), plans = useAsync(listPlans), [editing, setEditing] = useState<{ plan: Plan | null } | null>(null), list = plans.data;
  return (
    <Part><Head title={w.extra.goals} all={list?.length ? w.money.goal : undefined} onAll={() => setEditing({ plan: null })} />
      <View style={{ paddingHorizontal: 20, marginTop: -6 }}>
        {plans.error && !list ? <Missing say={w.missing} again={w.again} onAgain={plans.refresh} /> : !list ? <Shape h={84} /> : !list.length ? <View style={{ gap: 12, alignItems: 'flex-start' }}><T c={l.soft}>{w.extra.goalLine}</T><Btn title={w.money.goal} tone="line" small icon="flag-outline" onPress={() => setEditing({ plan: null })} /></View>
          : list.map((p) => {
            const part = p.targetRatings > 0 && rating !== null ? Math.min(1, rating / p.targetRatings) : null, aim = seen ? formatPrice(p.targetEarnings, 'USD') : '••••••';
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${tr(periodLabel(p))}${seen ? `, ${aim}` : ''}`} onPress={() => { feel(); setEditing({ plan: p }); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: l.rule, opacity: pressed ? 0.6 : 1 })}>
                <Ring part={part ?? 0} size={68} thick={7}><T b style={{ fontSize: 19 }}>{part === null ? '?' : rating!.toFixed(1)}</T></Ring>
                <View style={{ flex: 1 }}><T k="h3" part numberOfLines={2}>{p.name}</T><T c={l.soft}>{tr(periodLabel(p))}</T><T b>{aim}</T>{p.targetRatings > 0 && <T k="fine">{`${tr('Rating target')} ${p.targetRatings.toFixed(1)}`}</T>}</View>
              </Pressable>
            );
          })}
      </View>
      {editing && <GoalForm plan={editing.plan} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await plans.refresh(); }} />}
    </Part>
  );
}

export function Grow({ firstName, id }: { firstName?: string; id?: string | number }) {
  const l = useLook(), w = useHomeWords(), m = useMilestoneCopy(), s = useReferralStrings(), go = useGo(), { stats, status, reload } = useReferralStats(true), congrats = useMilestoneCongrats(stats), me = id ? String(id) : undefined, url = useAsync(useCallback(() => photographerProfileUrl(me), [me]));
  const [menu, setMenu] = useState(false), [invite, setInvite] = useState(false), k = stats ? cardModel(stats) : null;
  const share = async () => { try { await Share.share({ message: `Book a photography session with ${firstName || 'me'} on Connekyt: ${await photographerProfileUrl(me)}` }); } catch { /* the person closed the sheet of the phone */ } };
  return (
    <Part><Head title={w.extra.grow} />
      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        {!k && status === 'error' ? <Missing say={m.loadError} again={m.retry} onAgain={reload} /> : !k ? <Shape h={104} /> : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Ring part={k.maxRate ? 1 : k.pct / 100} size={104} thick={10} color={l.pink}><T b style={{ fontSize: 29, lineHeight: 32 }}>{k.share}%</T></Ring>
            <View style={{ flex: 1, gap: 2 }}><T k="h3" part>{m.growTitle}</T><T c={l.soft}>{k.maxRate ? m.maxTitle : fillCopy(m.progress, { n: k.qualified, target: k.target })}</T><Btn title={k.maxRate ? m.viewSaleEarnings : m.milestones} tone="text" small onPress={() => go(k.maxRate ? '/transactions' : '/referral-milestones')} style={{ alignSelf: 'flex-start' }} /></View>
          </View>
        )}
        <Btn title={s.ui.cardTitle} tone="line" icon="share-social-outline" wide onPress={() => setMenu(true)} />
        <ReferredChecklistCard referral={stats?.myReferral ?? null} />
      </View>
      <ShareMenuSheet visible={menu} onClose={() => setMenu(false)} canAlbum onAlbum={() => go('/photos')} onProfile={share} onReferral={() => setInvite(true)} referralHidden={stats?.maxRate === true} profileUrl={url.data ?? env.webBaseUrl} chip={chipText(stats)} />
      <ReferralSheet visible={invite} onClose={() => setInvite(false)} />
      <MilestoneCongratsSheet unlocked={congrats.unlocked} onDismiss={congrats.dismiss} onInviteMore={() => { congrats.dismiss(); setInvite(true); }} onViewMilestones={() => { congrats.dismiss(); go('/referral-milestones'); }} />
    </Part>
  );
}
