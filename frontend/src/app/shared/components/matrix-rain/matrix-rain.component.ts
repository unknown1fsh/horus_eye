import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';

@Component({
  selector: 'app-matrix-rain',
  standalone: true,
  template: `<canvas #canvas [style.opacity]="opacity" class="matrix-canvas"></canvas>`,
  styles: [`
    .matrix-canvas {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 0;
      pointer-events: none;
      transition: opacity 0.5s ease;
    }
  `]
})
export class MatrixRainComponent implements OnInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @Input() opacity: number = 0.12;

  private animationId: number | null = null;
  private resizeListener: (() => void) | null = null;

  ngOnInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d')!;

    // Set canvas dimensions
    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    resize();

    this.resizeListener = () => resize();
    window.addEventListener('resize', this.resizeListener);

    // Matrix characters (Katakana, English letters, and numbers)
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$+-*<>:=%#@' + 
      'ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ';
    const charArray = chars.split('');

    const fontSize = 14;
    let columns = Math.floor(canvas.width / fontSize) + 2;

    // Track y coordinates for each column
    let drops: number[] = [];
    const initDrops = () => {
      drops = [];
      columns = Math.floor(canvas.width / fontSize) + 2;
      for (let x = 0; x < columns; x++) {
        drops[x] = Math.random() * -100; // Start at different random heights
      }
    };
    initDrops();

    // Re-initialize drops when window size triggers columns change
    const checkColumns = () => {
      const currentCols = Math.floor(canvas.width / fontSize) + 2;
      if (currentCols !== columns) {
        initDrops();
      }
    };

    const draw = () => {
      checkColumns();
      // Draw transparent black rectangle to create trail effect
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#00ff41'; // Matrix neon green
      ctx.font = fontSize + 'px monospace';

      for (let i = 0; i < drops.length; i++) {
        const char = charArray[Math.floor(Math.random() * charArray.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Draw character
        ctx.fillText(char, x, y);

        // Randomly reset drop to top or move down
        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      this.animationId = requestAnimationFrame(draw);
    };

    draw();
  }

  ngOnDestroy(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
  }
}
