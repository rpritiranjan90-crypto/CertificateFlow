import React, { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { fabric } from 'fabric';
import { TemplateField } from '../../types/template';

interface DesignerCanvasProps {
  bgUrl: string | null;
  bgWidth: number;
  bgHeight: number;
  fields: TemplateField[];
  selectedFieldId: string | null;
  zoom: number;
  onSelectField: (id: string | null) => void;
  onUpdateFieldPosition: (id: string, x: number, y: number) => void;
  onDeleteSelectedField: () => void;
}

export const DesignerCanvas: React.FC<DesignerCanvasProps> = ({
  bgUrl,
  bgWidth,
  bgHeight,
  fields,
  selectedFieldId,
  zoom,
  onSelectField,
  onUpdateFieldPosition,
  onDeleteSelectedField,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const isInternalUpdateRef = useRef(false);

  const canvasWidth = bgWidth || 1200;
  const canvasHeight = bgHeight || 800;

  // 1. Initialize Fabric Canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: canvasWidth,
      height: canvasHeight,
      preserveObjectStacking: true,
      selection: true,
      backgroundColor: bgUrl ? undefined : '#FFFFFF',
    });

    fabricCanvasRef.current = canvas;

    // Selection event handlers
    const handleSelection = (e: any) => {
      if (isInternalUpdateRef.current) return;
      const activeObj = e.selected?.[0] || canvas.getActiveObject();
      if (activeObj && (activeObj as any).dataFieldId) {
        onSelectField((activeObj as any).dataFieldId);
      }
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', () => {
      if (!isInternalUpdateRef.current) {
        onSelectField(null);
      }
    });

    // Object movement handler
    canvas.on('object:modified', (e) => {
      const obj = e.target;
      if (obj && (obj as any).dataFieldId) {
        const id = (obj as any).dataFieldId;
        const x = obj.left || 0;
        const y = obj.top || 0;
        onUpdateFieldPosition(id, x, y);
      }
    });

    canvas.on('object:moving', (e) => {
      const obj = e.target;
      if (obj && (obj as any).dataFieldId) {
        const id = (obj as any).dataFieldId;
        const x = obj.left || 0;
        const y = obj.top || 0;
        onUpdateFieldPosition(id, x, y);
      }
    });

    // Keyboard listener for deletion
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // Only trigger if not editing inside an input/textarea
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;

        const active = canvas.getActiveObject();
        if (active && (active as any).dataFieldId) {
          e.preventDefault();
          onDeleteSelectedField();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, [canvasWidth, canvasHeight]);

  // 2. Set Background Image
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (bgUrl) {
      fabric.Image.fromURL(
        bgUrl,
        (img) => {
          if (!canvas || !img.width || !img.height) return;
          img.scaleX = canvasWidth / img.width;
          img.scaleY = canvasHeight / img.height;
          canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas), {
            originX: 'left',
            originY: 'top',
          });
        },
        { crossOrigin: 'anonymous' }
      );
    } else {
      canvas.setBackgroundColor('#FFFFFF', canvas.renderAll.bind(canvas));
    }
  }, [bgUrl, canvasWidth, canvasHeight]);

  // 3. Synchronize Fields to Fabric Objects
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    isInternalUpdateRef.current = true;

    // Get existing objects
    const existingObjects = canvas.getObjects();
    const existingMap = new Map<string, fabric.Object>();
    existingObjects.forEach((obj) => {
      const fieldId = (obj as any).dataFieldId;
      if (fieldId) {
        existingMap.set(fieldId, obj);
      }
    });

    const currentFieldIds = new Set(fields.map((f) => f.id));

    // Remove obsolete objects
    existingObjects.forEach((obj) => {
      const fieldId = (obj as any).dataFieldId;
      if (fieldId && !currentFieldIds.has(fieldId)) {
        canvas.remove(obj);
      }
    });

    // Add or update objects
    fields.forEach((field) => {
      if (!field.id) return;

      const originX =
        field.typography.alignment === 'center'
          ? 'center'
          : field.typography.alignment === 'right'
          ? 'right'
          : 'left';

      const displayText = field.default_text || `{{${field.field_key}}}`;

      let obj = existingMap.get(field.id) as fabric.IText | undefined;

      if (obj) {
        // Update existing fabric object
        obj.set({
          text: displayText,
          left: field.x,
          top: field.y,
          fontSize: field.typography.font_size || 24,
          fontFamily: field.typography.font_family || 'Inter',
          fontWeight: field.typography.font_weight || 'normal',
          fontStyle: (field.typography.font_style as any) || 'normal',
          fill: field.typography.color || '#000000',
          textAlign: field.typography.alignment || 'left',
          originX: originX,
        });
      } else {
        // Create new fabric object
        const newObj = new fabric.IText(displayText, {
          left: field.x,
          top: field.y,
          fontSize: field.typography.font_size || 24,
          fontFamily: field.typography.font_family || 'Inter',
          fontWeight: field.typography.font_weight || 'normal',
          fontStyle: (field.typography.font_style as any) || 'normal',
          fill: field.typography.color || '#000000',
          textAlign: field.typography.alignment || 'left',
          originX: originX,
          originY: 'middle',
          cornerColor: '#6366F1',
          cornerStyle: 'circle',
          cornerSize: 8,
          transparentCorners: false,
          borderColor: '#6366F1',
          hasRotatingPoint: false,
          lockScalingFlip: true,
          padding: 6,
        });

        (newObj as any).dataFieldId = field.id;
        (newObj as any).dataFieldKey = field.field_key;

        canvas.add(newObj);
      }
    });

    // Sync selection
    if (selectedFieldId) {
      const activeObj = canvas
        .getObjects()
        .find((o) => (o as any).dataFieldId === selectedFieldId);
      if (activeObj && canvas.getActiveObject() !== activeObj) {
        canvas.setActiveObject(activeObj);
      }
    } else {
      canvas.discardActiveObject();
    }

    canvas.renderAll();
    isInternalUpdateRef.current = false;
  }, [fields, selectedFieldId]);

  return (
    <Box
      sx={{
        flexGrow: 1,
        height: 'calc(100vh - 64px)',
        bgcolor: '#0B0F19',
        overflow: 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 4,
        position: 'relative',
        backgroundImage:
          'radial-gradient(circle at 1px 1px, #1E293B 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      <Box
        sx={{
          transform: `scale(${zoom})`,
          transformOrigin: 'center center',
          transition: 'transform 0.15s ease-out',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
          borderRadius: 1,
          overflow: 'hidden',
          border: '1px solid #334155',
          bgcolor: bgUrl ? 'transparent' : '#FFFFFF',
        }}
      >
        <canvas ref={canvasRef} />
      </Box>

      {/* Helper floating hint */}
      {!bgUrl && (
        <Box
          sx={{
            position: 'absolute',
            bottom: 24,
            bgcolor: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid #334155',
            backdropFilter: 'blur(8px)',
            py: 1,
            px: 2,
            borderRadius: 2,
            color: '#94A3B8',
          }}
        >
          <Typography variant="caption">
            💡 Tip: Upload a background image from the left panel to match your certificate dimensions.
          </Typography>
        </Box>
      )}
    </Box>
  );
};
