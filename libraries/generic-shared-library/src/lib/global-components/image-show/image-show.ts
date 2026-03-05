import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'image-show',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-show.html',
  styleUrl: './image-show.css',
})
export class ImageShow {
  @Input() data: any;

  get titleText(): string {
    return String(this.data?.title ?? this.data?.text ?? '').trim();
  }

  get bodyText(): string {
    return String(this.data?.description ?? this.data?.subText ?? this.data?.caption ?? '').trim();
  }

  get imagePath(): string {
    return String(
      this.data?.imagePath ??
      this.data?.src ??
      this.data?.imageUrl ??
      this.data?.path ??
      '',
    ).trim();
  }

  get altText(): string {
    return String(this.data?.alt ?? this.data?.title ?? 'image').trim();
  }
}
