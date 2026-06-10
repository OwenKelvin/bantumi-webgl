import { Component, Type } from '@angular/core';

export interface Slide {
  id: string;
  title: string;
  subtitle?: string;
  route: string;
  component: Type<unknown>;
  icon?: string;
}

export interface SlideState {
  currentIndex: number;
  totalSlides: number;
  progress: number;
  direction: 'forward' | 'backward';
}
