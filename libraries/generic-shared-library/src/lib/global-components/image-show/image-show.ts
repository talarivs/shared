import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'image-show',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-show.html',
  styleUrl: './image-show.css',
})
export class ImageShow implements OnInit {
  @Input() data: any;
  imageSrc = '';

  get titleText(): string {
    return String(this.data?.title ?? this.data?.text ?? '').trim();
  }

  get bodyText(): string {
    return String(this.data?.description ?? this.data?.subText ?? this.data?.caption ?? '').trim();
  }

  ngOnInit(): void {
    this.imageSrc = this.resolveImagePath();
    console.log("data in image json", this.data);
  }

  private resolveImagePath(): string {
    const rawPath = String(
      this.data?.imagePath ??
      this.data?.src ??
      this.data?.imageUrl ??
      this.data?.path ??
      '',
    ).trim();

    if (!rawPath) return '';

    // Keep absolute/protocol/data URLs unchanged.
    if (
      rawPath.startsWith('/') ||
      /^https?:\/\//i.test(rawPath) ||
      rawPath.startsWith('data:')
    ) {
      return rawPath;
    }

    // Normalize app asset paths so they work on nested routes.
    if (rawPath.startsWith('./assets/')) {
      return `/${rawPath.substring(2)}`;
    }
    if (rawPath.startsWith('assets/')) {
      return `/${rawPath}`;
    }

    return rawPath;
  }

  get altText(): string {
    return String(this.data?.alt ?? this.data?.title ?? 'image').trim();
  }

  /** True when the widget has structured content defined in the JSON */
  get hasContent(): boolean {
    return !!(this.data?.content);
  }

  get contentSections(): any[] {
    return this.data?.content?.leftSections ?? [];
  }

  get contentTables(): any[] {
    return this.data?.content?.tables ?? [];
  }

  /** Returns true when an item (in a section) has a bold prefix */
  isBoldItem(item: any): boolean {
    return typeof item === 'object' && !!item.bold;
  }

  /** Returns true when an item is a plain text-only object (no bold, just linebreak text) */
  isTextItem(item: any): boolean {
    return typeof item === 'object' && !item.bold && !!item.text;
  }

  /** For backwards compatibility: also show if imagePath points to aa images */
  get isAssumptionApproach(): boolean {
    return this.imageSrc != null && (this.imageSrc.includes('aa.png') || this.imageSrc.includes('aa2.png') || this.imageSrc.includes('aa3.png'));
  }
}
