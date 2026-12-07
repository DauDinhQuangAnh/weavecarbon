import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

/** Standard page header: title + one-line description + optional actions.
 *  Tiêu đề là <h2>: thanh đầu trang dashboard đã giữ <h1> duy nhất của trang. */
const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions, meta }) => (
  <div className="mb-4 flex flex-col gap-2.5 sm:mb-6 sm:gap-3 lg:flex-row lg:items-start lg:justify-between">
    <div className="min-w-0 flex-1">
      <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{title}</h2>
      {description && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">{description}</p>}
      {meta && <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">{meta}</div>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export default PageHeader;
