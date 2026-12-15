import { StyleSheet } from 'react-native';
import { BRAND_COLORS } from '@miyxmoto/shared';

export const MOBILE_THEME = {
  background: '#F7F7F8',
  surface: BRAND_COLORS.white,
  border: '#E7E7EA',
  text: BRAND_COLORS.nearBlack,
  muted: '#6B7280',
  softMaroon: '#FDE8EC',
  maroonTint: '#FFF5F7',
  success: '#047857',
  warning: '#B45309',
  danger: BRAND_COLORS.accentRed,
} as const;

export const sharedStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: MOBILE_THEME.background,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: MOBILE_THEME.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MOBILE_THEME.border,
    borderTopWidth: 3,
    borderTopColor: BRAND_COLORS.primaryMaroon,
    shadowColor: '#4A0018',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: MOBILE_THEME.text,
    marginTop: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: MOBILE_THEME.text,
  },
  sub: {
    fontSize: 12,
    color: MOBILE_THEME.muted,
    marginTop: 2,
  },
  chip: {
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: '#F3F4F6',
    color: '#374151',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  primaryButton: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: BRAND_COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 12,
    backgroundColor: BRAND_COLORS.white,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 14,
    color: MOBILE_THEME.text,
  },
  banner: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 10,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: MOBILE_THEME.text,
  },
});
