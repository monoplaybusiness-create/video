import { Composition, Folder } from "remotion";
import { Slideshow, SlideshowProps } from "./Slideshow";
import { FPS, TOTAL_FRAMES } from "./timeline";

const SAMPLE_FRAMES = 15 * FPS; // 15-second style samples

export const MyComposition = () => {
  return (
    <>
      <Folder name="Style-Samples">
        <Composition
          id="Sample1-Calm"
          component={Slideshow}
          durationInFrames={SAMPLE_FRAMES}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ variant: "calm", showCaptions: false } as SlideshowProps}
        />
        <Composition
          id="Sample2-Energetic"
          component={Slideshow}
          durationInFrames={SAMPLE_FRAMES}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ variant: "energetic", showCaptions: true } as SlideshowProps}
        />
        <Composition
          id="Sample3-Storybook"
          component={Slideshow}
          durationInFrames={SAMPLE_FRAMES}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ variant: "storybook", showCaptions: true } as SlideshowProps}
        />
      </Folder>

      {/* Full video: approved Calm style with simple subtitles. */}
      <Composition
        id="MyComp"
        component={Slideshow}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{ variant: "calm", showCaptions: true } as SlideshowProps}
      />
    </>
  );
};
