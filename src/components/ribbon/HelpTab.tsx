import React from 'react';
import {
  BarChart2,
  Bug,
  Compass,
  FileText,
  Info,
  Keyboard,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  SimpleBtn,
} from './RibbonControls';

export const HelpTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
}) => {
  const { t } = useI18n();
  const {
    onShowStatsSummary,
    onOpenHelp,
    onOpenBetaReleaseNotes,
  } = ribbonProps;

  if (isClassic) {
    return (
      <>
        <RibbonGroup label={t('ribbon.group.guide')}>
          <BigBtn
            title={t('ribbon.help.shortcutsTitle')}
            label={t('ribbon.help.shortcuts')}
            primary
            icon={<Keyboard className="w-5 h-5" />}
            onClick={() => onOpenHelp('shortcuts')}
          />
          <BigBtn
            title={t('ribbon.help.tourTitle')}
            label={t('ribbon.help.tour')}
            icon={<Compass className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('tour')}
          />
          <BigBtn
            title={t('ribbon.help.whatsNewTitle')}
            label={t('ribbon.help.whatsNew')}
            icon={<Sparkles className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('whats-new')}
          />
        </RibbonGroup>
        <RibbonGroup label={t('ribbon.group.supportInfo')}>
          <BigBtn
            title={t('ribbon.help.bugReportTitle')}
            label={t('ribbon.help.bugReport')}
            icon={<Bug className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('bug-report')}
          />
          <BigBtn
            title={t('ribbon.help.aboutTitle')}
            label={t('ribbon.help.about')}
            icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('about')}
          />
          {onOpenBetaReleaseNotes && (
            <BigBtn
              title={t('ribbon.help.releaseNotesTitle')}
              label={t('ribbon.help.releaseNotes')}
              icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />}
              onClick={onOpenBetaReleaseNotes}
            />
          )}
          <BigBtn
            title={t('ribbon.help.statsTitle')}
            label={t('ribbon.help.stats')}
            icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={onShowStatsSummary}
          />
        </RibbonGroup>
      </>
    );
  }

  return (
    <>
      <SimpleBtn title={t('ribbon.help.shortcutsTitle')} onClick={() => onOpenHelp('shortcuts')}>
        <Keyboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>{t('ribbon.help.shortcuts')}</span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.help.tourTitle')} onClick={() => onOpenHelp('tour')}>
        <Compass className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>{t('ribbon.help.tourShort')}</span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.help.whatsNewTitle')} onClick={() => onOpenHelp('whats-new')}>
        <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>{t('ribbon.help.whatsNewShort')}</span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.help.bugReportTitle')} onClick={() => onOpenHelp('bug-report')}>
        <Bug className="w-3.5 h-3.5" />
        <span>{t('ribbon.help.bugReport')}</span>
      </SimpleBtn>
      <SimpleBtn title={t('ribbon.help.aboutTitle')} onClick={() => onOpenHelp('about')}>
        <Info className="w-3.5 h-3.5" />
        <span>{t('ribbon.help.aboutShort')}</span>
      </SimpleBtn>
      {onOpenBetaReleaseNotes && (
        <SimpleBtn title={t('ribbon.help.releaseNotesTitle')} onClick={onOpenBetaReleaseNotes}>
          <FileText className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.help.releaseNotes')}</span>
        </SimpleBtn>
      )}
    </>
  );
};
