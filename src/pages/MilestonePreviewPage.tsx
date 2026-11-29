import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function MilestonePreviewPage({
  title,
  milestoneLabel,
  description,
}: {
  title: string;
  milestoneLabel: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Badge tone="neutral">{milestoneLabel}</Badge>
        <h1 className="text-2xl font-bold mt-2">{title}</h1>
      </div>

      <Card className="space-y-4 p-6">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-[var(--muted)] leading-relaxed max-w-xl">{description}</p>
        <p className="text-xs text-[var(--muted)]">
          Per our milestone delivery plan, we build and test each module completely rather than adding fake buttons or placeholder logs.
        </p>
        <div>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
