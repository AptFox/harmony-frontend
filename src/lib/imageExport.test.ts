import { snapdom } from '@zumer/snapdom';
import { mocked } from 'jest-mock';
import {
  canShareImage,
  captureElementAsPng,
  shareImage,
} from '@/lib/imageExport';

jest.mock('@zumer/snapdom', () => ({ snapdom: jest.fn() }));

const snapdomMock = mocked(snapdom);
const pngImage = new Blob(['png'], { type: 'image/png' });

describe('captureElementAsPng', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
  });

  it('captures the element at the given scale as a PNG', async () => {
    const toBlob = jest.fn().mockResolvedValue(pngImage);
    snapdomMock.mockResolvedValue({ toBlob } as never);
    const element = document.createElement('div');

    const image = await captureElementAsPng(element, 2.5);

    expect(snapdomMock).toHaveBeenCalledWith(element, {
      scale: 2.5,
      embedFonts: true,
    });
    expect(toBlob).toHaveBeenCalledWith({ format: 'png' });
    expect(image).toBe(pngImage);
  });
});

describe('sharing', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: undefined,
    });
  });

  it('cannot share when the browser has no share menu', () => {
    expect(canShareImage(pngImage, 'schedule.png')).toBe(false);
  });

  it('shares the image as a named PNG file', async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });

    await shareImage(pngImage, 'schedule.png', 'Team schedule');

    const sharedFile: File = share.mock.calls[0][0].files[0];
    expect(share.mock.calls[0][0].title).toBe('Team schedule');
    expect(sharedFile.name).toBe('schedule.png');
    expect(sharedFile.type).toBe('image/png');
  });
});
