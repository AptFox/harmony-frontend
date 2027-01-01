import { fireEvent, render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import { Dialog } from '@/components/ui/dialog';
import TeamScheduleScreenshotDialog from './teamScheduleScreenshotDialog';
import { useUser } from '@/contexts';
import {
  canShareImage,
  captureElementAsPng,
  downloadImage,
  shareImage,
} from '@/lib/imageExport';
import { getCurrentWeekStart } from '@/lib/availabilityUtils';

jest.mock('@/contexts', () => ({ useUser: jest.fn() }));
jest.mock('@/lib/imageExport');

const captureMock = mocked(captureElementAsPng);
const canShareMock = mocked(canShareImage);
const downloadMock = mocked(downloadImage);
const shareMock = mocked(shareImage);
const timeZoneId = 'America/New_York';
const pngImage = new Blob(['png'], { type: 'image/png' });
const weekStartDate = getCurrentWeekStart(timeZoneId).toPlainDate().toString();
const expectedFileName = `pl-spectre-schedule-${weekStartDate}.png`;

/** Opens the dialog for the PL Spectre team. */
function renderDialog() {
  render(
    <Dialog open>
      <TeamScheduleScreenshotDialog
        teamName="PL Spectre"
        confirmedSchedules={[]}
        selectedPlayers={[]}
        leagueTimeZoneId={timeZoneId}
      />
    </Dialog>
  );
}

describe('TeamScheduleScreenshotDialog', () => {
  beforeEach(() => {
    mocked(useUser).mockReturnValue({ user: undefined } as never);
    URL.createObjectURL = jest.fn(() => 'blob:schedule');
    URL.revokeObjectURL = jest.fn();
    captureMock.mockResolvedValue(pngImage);
    canShareMock.mockReturnValue(false);
  });

  it('previews the captured schedule image', async () => {
    renderDialog();

    expect(
      await screen.findByRole('img', { name: 'PL Spectre schedule' })
    ).toHaveAttribute('src', 'blob:schedule');
  });

  it('downloads the image named after the team and current week', async () => {
    renderDialog();
    await screen.findByRole('img', { name: 'PL Spectre schedule' });

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));

    expect(downloadMock).toHaveBeenCalledWith(pngImage, expectedFileName);
  });

  it('offers sharing only where the browser can share the image', async () => {
    canShareMock.mockReturnValue(true);
    renderDialog();

    fireEvent.click(await screen.findByRole('button', { name: 'Share image' }));

    expect(shareMock).toHaveBeenCalledWith(
      pngImage,
      expectedFileName,
      'PL Spectre schedule'
    );
  });

  it('hides the share button where the browser cannot share files', async () => {
    renderDialog();
    await screen.findByRole('img', { name: 'PL Spectre schedule' });

    expect(
      screen.queryByRole('button', { name: 'Share image' })
    ).not.toBeInTheDocument();
  });

  it('says the image is unavailable when capturing fails', async () => {
    captureMock.mockRejectedValue(new Error('capture failed'));
    renderDialog();

    expect(await screen.findByText('Image unavailable')).toBeInTheDocument();
  });
});
