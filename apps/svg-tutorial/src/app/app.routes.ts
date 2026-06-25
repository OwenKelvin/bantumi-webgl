import { Routes } from '@angular/router';
import { TitleSlide } from './slides/title-slide/title-slide';
import { InlineSvgSlide } from './slides/inline-svg-slide/inline-svg-slide';
import { DataBindingSlide } from './slides/data-binding-slide/data-binding-slide';
import { SvgComponentsSlide } from './slides/svg-components-slide/svg-components-slide';
import { AnimationSlide } from './slides/animation-slide/animation-slide';
import { GradientSvgSlide } from './slides/gradient-svg-slide/gradient-svg-slide';
import { MorphingSlide } from './slides/morphing-slide/morphing-slide';
import { WebglSlide } from './slides/webgl-slide/webgl-slide';
import { WebglMorphSlide } from './slides/webgl-morph-slide/webgl-morph-slide';
import { ComingSoonSlide } from './slides/coming-soon-slide/coming-soon-slide';
import { QuestionsSlide } from './slides/questions-slide/questions-slide';

export const appRoutes: Routes = [
  { path: '', redirectTo: 'slide/1', pathMatch: 'full' },
  { path: 'slide/1', component: TitleSlide },
  { path: 'slide/2', component: InlineSvgSlide },
  { path: 'slide/3', component: DataBindingSlide },
  { path: 'slide/4', component: SvgComponentsSlide },
  { path: 'slide/5', component: AnimationSlide },
  { path: 'slide/6', component: MorphingSlide },
  { path: 'slide/7', component: GradientSvgSlide },
  { path: 'slide/8', component: WebglSlide },
  { path: 'slide/9', component: WebglMorphSlide },
  { path: 'slide/10', component: ComingSoonSlide },
  { path: 'slide/11', component: QuestionsSlide },
];
