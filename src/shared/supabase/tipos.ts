export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      acuerdos_aporte: {
        Row: {
          acordado_en: string
          anio_id: string
          created_at: string
          escuela_id: string
          familia_id: string
          horas_mensuales: number
          id: string
          monto_mensual: number
          notas: string | null
          tramo_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acordado_en?: string
          anio_id: string
          created_at?: string
          escuela_id: string
          familia_id: string
          horas_mensuales?: number
          id?: string
          monto_mensual?: number
          notas?: string | null
          tramo_id?: string | null
          updated_at?: string
        }
        Update: {
          acordado_en?: string
          anio_id?: string
          created_at?: string
          escuela_id?: string
          familia_id?: string
          horas_mensuales?: number
          id?: string
          monto_mensual?: number
          notas?: string | null
          tramo_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "acuerdos_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "acuerdos_aporte_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acuerdos_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "acuerdos_tramo_fk"
            columns: ["tramo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "tramos_aporte"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      anios_escolares: {
        Row: {
          activo: boolean
          created_at: string
          escuela_id: string
          fin: string
          id: string
          inicio: string
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          escuela_id: string
          fin: string
          id?: string
          inicio: string
          nombre: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          escuela_id?: string
          fin?: string
          id?: string
          inicio?: string
          nombre?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anios_escolares_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      antecedentes_de_cuidado: {
        Row: {
          clase: string
          created_at: string
          descripcion: string
          escuela_id: string
          hasta: string | null
          id: string
          nino_id: string
          que_hacer: string | null
          registrado_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clase: string
          created_at?: string
          descripcion: string
          escuela_id: string
          hasta?: string | null
          id?: string
          nino_id: string
          que_hacer?: string | null
          registrado_por?: string | null
          updated_at?: string
        }
        Update: {
          clase?: string
          created_at?: string
          descripcion?: string
          escuela_id?: string
          hasta?: string | null
          id?: string
          nino_id?: string
          que_hacer?: string | null
          registrado_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "antecedentes_de_cuidado_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "antecedentes_de_cuidado_nino_fk"
            columns: ["nino_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ninos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "antecedentes_de_cuidado_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      aportes: {
        Row: {
          anio_id: string
          campana_id: string | null
          comision_id: string | null
          created_at: string
          descripcion: string | null
          escuela_id: string
          estado: Database["public"]["Enums"]["estado_aporte"]
          familia_id: string
          fecha: string
          horas: number | null
          id: string
          moneda: Database["public"]["Enums"]["moneda_aporte"]
          monto: number | null
          periodo: string | null
          registrado_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anio_id: string
          campana_id?: string | null
          comision_id?: string | null
          created_at?: string
          descripcion?: string | null
          escuela_id: string
          estado?: Database["public"]["Enums"]["estado_aporte"]
          familia_id: string
          fecha?: string
          horas?: number | null
          id?: string
          moneda: Database["public"]["Enums"]["moneda_aporte"]
          monto?: number | null
          periodo?: string | null
          registrado_por?: string | null
          updated_at?: string
        }
        Update: {
          anio_id?: string
          campana_id?: string | null
          comision_id?: string | null
          created_at?: string
          descripcion?: string | null
          escuela_id?: string
          estado?: Database["public"]["Enums"]["estado_aporte"]
          familia_id?: string
          fecha?: string
          horas?: number | null
          id?: string
          moneda?: Database["public"]["Enums"]["moneda_aporte"]
          monto?: number | null
          periodo?: string | null
          registrado_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aportes_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "aportes_campana_fk"
            columns: ["campana_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "campanas"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "aportes_comision_fk"
            columns: ["comision_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "comisiones"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "aportes_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aportes_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "aportes_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      asistente_de_escuela: {
        Row: {
          activo: boolean
          created_at: string
          escuela_id: string
          id: string
          roles: Database["public"]["Enums"]["rol_escuela"][]
          tope_diario_por_persona: number
          tope_mensual: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          escuela_id: string
          id?: string
          roles?: Database["public"]["Enums"]["rol_escuela"][]
          tope_diario_por_persona?: number
          tope_mensual?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          escuela_id?: string
          id?: string
          roles?: Database["public"]["Enums"]["rol_escuela"][]
          tope_diario_por_persona?: number
          tope_mensual?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asistente_de_escuela_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: true
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          actor: string | null
          datos_antes: Json | null
          datos_despues: Json | null
          escuela_id: string | null
          id: number
          ocurrido_en: string
          operacion: string
          registro_id: string | null
          tabla: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          datos_antes?: Json | null
          datos_despues?: Json | null
          escuela_id?: string | null
          id?: never
          ocurrido_en?: string
          operacion: string
          registro_id?: string | null
          tabla: string
        }
        Update: {
          actor?: string | null
          datos_antes?: Json | null
          datos_despues?: Json | null
          escuela_id?: string | null
          id?: never
          ocurrido_en?: string
          operacion?: string
          registro_id?: string | null
          tabla?: string
        }
        Relationships: []
      }
      campanas: {
        Row: {
          activa: boolean
          anio_id: string | null
          comision_id: string | null
          created_at: string
          descripcion: string | null
          epoca_id: string | null
          escuela_id: string
          fin: string | null
          id: string
          inicio: string | null
          meta_horas: number | null
          meta_monto: number | null
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          anio_id?: string | null
          comision_id?: string | null
          created_at?: string
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id: string
          fin?: string | null
          id?: string
          inicio?: string | null
          meta_horas?: number | null
          meta_monto?: number | null
          nombre: string
          updated_at?: string
        }
        Update: {
          activa?: boolean
          anio_id?: string | null
          comision_id?: string | null
          created_at?: string
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id?: string
          fin?: string | null
          id?: string
          inicio?: string | null
          meta_horas?: number | null
          meta_monto?: number | null
          nombre?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanas_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "campanas_comision_fk"
            columns: ["comision_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "comisiones"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "campanas_epoca_fk"
            columns: ["epoca_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "epocas"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "campanas_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclos: {
        Row: {
          acento: string
          created_at: string
          escuela_id: string
          id: string
          modalidad: Database["public"]["Enums"]["modalidad_ciclo"]
          nombre: string
          orden: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acento?: string
          created_at?: string
          escuela_id: string
          id?: string
          modalidad: Database["public"]["Enums"]["modalidad_ciclo"]
          nombre: string
          orden?: number
          updated_at?: string
        }
        Update: {
          acento?: string
          created_at?: string
          escuela_id?: string
          id?: string
          modalidad?: Database["public"]["Enums"]["modalidad_ciclo"]
          nombre?: string
          orden?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      comision_miembros: {
        Row: {
          comision_id: string
          coordina: boolean
          created_at: string
          escuela_id: string
          id: string
          perfil_id: string
        }
        ComputedFields: never
        Insert: {
          comision_id: string
          coordina?: boolean
          created_at?: string
          escuela_id: string
          id?: string
          perfil_id: string
        }
        Update: {
          comision_id?: string
          coordina?: boolean
          created_at?: string
          escuela_id?: string
          id?: string
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comision_miembros_comision_fk"
            columns: ["comision_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "comisiones"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "comision_miembros_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comision_miembros_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comisiones: {
        Row: {
          activa: boolean
          created_at: string
          descripcion: string | null
          escuela_id: string
          id: string
          nombre: string
          updated_at: string
          ve_economia: boolean
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          created_at?: string
          descripcion?: string | null
          escuela_id: string
          id?: string
          nombre: string
          updated_at?: string
          ve_economia?: boolean
        }
        Update: {
          activa?: boolean
          created_at?: string
          descripcion?: string | null
          escuela_id?: string
          id?: string
          nombre?: string
          updated_at?: string
          ve_economia?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "comisiones_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      confirmaciones_de_cuidado: {
        Row: {
          confirmada_en: string
          confirmada_por: string | null
          escuela_id: string
          id: string
          medio: string
          nino_id: string
        }
        ComputedFields: never
        Insert: {
          confirmada_en?: string
          confirmada_por?: string | null
          escuela_id: string
          id?: string
          medio?: string
          nino_id: string
        }
        Update: {
          confirmada_en?: string
          confirmada_por?: string | null
          escuela_id?: string
          id?: string
          medio?: string
          nino_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confirmaciones_de_cuidado_confirmada_por_fkey"
            columns: ["confirmada_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confirmaciones_de_cuidado_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confirmaciones_de_cuidado_nino_fk"
            columns: ["nino_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ninos"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      confirmaciones_de_ficha: {
        Row: {
          confirmada_en: string
          confirmada_por: string | null
          escuela_id: string
          familia_id: string
          id: string
          medio: string
        }
        ComputedFields: never
        Insert: {
          confirmada_en?: string
          confirmada_por?: string | null
          escuela_id: string
          familia_id: string
          id?: string
          medio?: string
        }
        Update: {
          confirmada_en?: string
          confirmada_por?: string | null
          escuela_id?: string
          familia_id?: string
          id?: string
          medio?: string
        }
        Relationships: [
          {
            foreignKeyName: "confirmaciones_de_ficha_confirmada_por_fkey"
            columns: ["confirmada_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confirmaciones_de_ficha_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confirmaciones_de_ficha_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      consentimientos: {
        Row: {
          created_at: string
          escuela_id: string
          familia_id: string
          fecha_del_papel: string | null
          id: string
          medio: string
          otorgado: boolean
          respondido_en: string
          respondido_por: string | null
          texto_id: string
          tipo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escuela_id: string
          familia_id: string
          fecha_del_papel?: string | null
          id?: string
          medio?: string
          otorgado: boolean
          respondido_en?: string
          respondido_por?: string | null
          texto_id: string
          tipo_id: string
        }
        Update: {
          created_at?: string
          escuela_id?: string
          familia_id?: string
          fecha_del_papel?: string | null
          id?: string
          medio?: string
          otorgado?: boolean
          respondido_en?: string
          respondido_por?: string | null
          texto_id?: string
          tipo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consentimientos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consentimientos_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "consentimientos_respondido_por_fkey"
            columns: ["respondido_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consentimientos_texto_fk"
            columns: ["texto_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "textos_consentimiento"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "consentimientos_tipo_fk"
            columns: ["tipo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "tipos_consentimiento"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      consultas_al_asistente: {
        Row: {
          cerrada_en: string | null
          created_at: string
          escuela_id: string
          estado: string
          id: string
          modelo: string | null
          perfil_id: string
          tokens_cache_escritura: number
          tokens_cache_lectura: number
          tokens_entrada: number
          tokens_salida: number
        }
        ComputedFields: never
        Insert: {
          cerrada_en?: string | null
          created_at?: string
          escuela_id: string
          estado?: string
          id?: string
          modelo?: string | null
          perfil_id: string
          tokens_cache_escritura?: number
          tokens_cache_lectura?: number
          tokens_entrada?: number
          tokens_salida?: number
        }
        Update: {
          cerrada_en?: string | null
          created_at?: string
          escuela_id?: string
          estado?: string
          id?: string
          modelo?: string | null
          perfil_id?: string
          tokens_cache_escritura?: number
          tokens_cache_lectura?: number
          tokens_entrada?: number
          tokens_salida?: number
        }
        Relationships: [
          {
            foreignKeyName: "consultas_al_asistente_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultas_al_asistente_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      correos: {
        Row: {
          created_at: string
          datos: NonNullable<Json>
          encolado_por: string | null
          enviado_en: string | null
          error: string | null
          escuela_id: string
          estado: string
          id: string
          intentos: number
          motivo: string
          perfil_id: string
          referencia: string | null
          tomado_en: string | null
          vence_en: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datos?: NonNullable<Json>
          encolado_por?: string | null
          enviado_en?: string | null
          error?: string | null
          escuela_id: string
          estado?: string
          id?: string
          intentos?: number
          motivo: string
          perfil_id: string
          referencia?: string | null
          tomado_en?: string | null
          vence_en: string
        }
        Update: {
          created_at?: string
          datos?: NonNullable<Json>
          encolado_por?: string | null
          enviado_en?: string | null
          error?: string | null
          escuela_id?: string
          estado?: string
          id?: string
          intentos?: number
          motivo?: string
          perfil_id?: string
          referencia?: string | null
          tomado_en?: string | null
          vence_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "correos_encolado_por_fkey"
            columns: ["encolado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correos_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_del_asistente: {
        Row: {
          activo: boolean
          contenido: string
          creado_por: string | null
          created_at: string
          escuela_id: string
          id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          contenido: string
          creado_por?: string | null
          created_at?: string
          escuela_id: string
          id?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          contenido?: string
          creado_por?: string | null
          created_at?: string
          escuela_id?: string
          id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_del_asistente_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_del_asistente_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      enlaces_de_nino: {
        Row: {
          created_at: string
          escuela_id: string
          id: string
          nino_id: string
          seccion: string
          titulo: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escuela_id: string
          id?: string
          nino_id: string
          seccion: string
          titulo: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          escuela_id?: string
          id?: string
          nino_id?: string
          seccion?: string
          titulo?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "enlaces_de_nino_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enlaces_de_nino_nino_fk"
            columns: ["nino_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ninos"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      epocas: {
        Row: {
          anio_id: string
          created_at: string
          escuela_id: string
          fin: string
          grupo_id: string | null
          id: string
          inicio: string
          nombre: string
          orden: number
          tema: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anio_id: string
          created_at?: string
          escuela_id: string
          fin: string
          grupo_id?: string | null
          id?: string
          inicio: string
          nombre: string
          orden?: number
          tema?: string | null
          updated_at?: string
        }
        Update: {
          anio_id?: string
          created_at?: string
          escuela_id?: string
          fin?: string
          grupo_id?: string | null
          id?: string
          inicio?: string
          nombre?: string
          orden?: number
          tema?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "epocas_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "epocas_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "epocas_grupo_fk"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      escuelas: {
        Row: {
          activa: boolean
          created_at: string
          hemisferio: string
          id: string
          idioma: string
          moneda: string
          nombre: string
          pais: string
          slug: string
          updated_at: string
          zona_horaria: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          created_at?: string
          hemisferio?: string
          id?: string
          idioma?: string
          moneda?: string
          nombre: string
          pais?: string
          slug: string
          updated_at?: string
          zona_horaria?: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          hemisferio?: string
          id?: string
          idioma?: string
          moneda?: string
          nombre?: string
          pais?: string
          slug?: string
          updated_at?: string
          zona_horaria?: string
        }
        Relationships: []
      }
      evento_inscripciones: {
        Row: {
          asistio: boolean | null
          created_at: string
          escuela_id: string
          evento_id: string
          id: string
          perfil_id: string
        }
        ComputedFields: never
        Insert: {
          asistio?: boolean | null
          created_at?: string
          escuela_id: string
          evento_id: string
          id?: string
          perfil_id: string
        }
        Update: {
          asistio?: boolean | null
          created_at?: string
          escuela_id?: string
          evento_id?: string
          id?: string
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_inscripciones_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_inscripciones_evento_fk"
            columns: ["evento_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "evento_inscripciones_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          anio_id: string | null
          created_at: string
          cupo: number | null
          descripcion: string | null
          epoca_id: string | null
          escuela_id: string
          fin: string | null
          grupo_id: string | null
          id: string
          inicio: string
          lugar: string | null
          publico: boolean
          requiere_inscripcion: boolean
          tipo: Database["public"]["Enums"]["tipo_evento"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anio_id?: string | null
          created_at?: string
          cupo?: number | null
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id: string
          fin?: string | null
          grupo_id?: string | null
          id?: string
          inicio: string
          lugar?: string | null
          publico?: boolean
          requiere_inscripcion?: boolean
          tipo: Database["public"]["Enums"]["tipo_evento"]
          titulo: string
          updated_at?: string
        }
        Update: {
          anio_id?: string | null
          created_at?: string
          cupo?: number | null
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id?: string
          fin?: string | null
          grupo_id?: string | null
          id?: string
          inicio?: string
          lugar?: string | null
          publico?: boolean
          requiere_inscripcion?: boolean
          tipo?: Database["public"]["Enums"]["tipo_evento"]
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "eventos_epoca_fk"
            columns: ["epoca_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "epocas"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "eventos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_grupo_fk"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      familia_contactos: {
        Row: {
          created_at: string
          es_emergencia: boolean
          escuela_id: string
          familia_id: string
          id: string
          nombre: string
          puede_retirar: boolean
          relacion: string
          telefono: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          es_emergencia?: boolean
          escuela_id: string
          familia_id: string
          id?: string
          nombre: string
          puede_retirar?: boolean
          relacion: string
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          es_emergencia?: boolean
          escuela_id?: string
          familia_id?: string
          id?: string
          nombre?: string
          puede_retirar?: boolean
          relacion?: string
          telefono?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "familia_contactos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "familia_contactos_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      familia_miembros: {
        Row: {
          created_at: string
          escuela_id: string
          familia_id: string
          id: string
          perfil_id: string
          principal: boolean
          relacion: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escuela_id: string
          familia_id: string
          id?: string
          perfil_id: string
          principal?: boolean
          relacion?: string | null
        }
        Update: {
          created_at?: string
          escuela_id?: string
          familia_id?: string
          id?: string
          perfil_id?: string
          principal?: boolean
          relacion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "familia_miembros_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "familia_miembros_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "familia_miembros_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      familias: {
        Row: {
          activa: boolean
          created_at: string
          escuela_id: string
          id: string
          ingreso: string | null
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          created_at?: string
          escuela_id: string
          id?: string
          ingreso?: string | null
          nombre: string
          updated_at?: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          escuela_id?: string
          id?: string
          ingreso?: string | null
          nombre?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "familias_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      festividades: {
        Row: {
          anio_id: string
          created_at: string
          descripcion: string | null
          epoca_id: string | null
          escuela_id: string
          fecha: string
          id: string
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anio_id: string
          created_at?: string
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id: string
          fecha: string
          id?: string
          nombre: string
          updated_at?: string
        }
        Update: {
          anio_id?: string
          created_at?: string
          descripcion?: string | null
          epoca_id?: string | null
          escuela_id?: string
          fecha?: string
          id?: string
          nombre?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "festividades_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "festividades_epoca_fk"
            columns: ["epoca_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "epocas"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "festividades_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      grupo_maestros: {
        Row: {
          created_at: string
          desde: string
          escuela_id: string
          grupo_id: string
          hasta: string | null
          id: string
          materia: string | null
          perfil_id: string
          tipo: Database["public"]["Enums"]["tipo_maestro"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desde?: string
          escuela_id: string
          grupo_id: string
          hasta?: string | null
          id?: string
          materia?: string | null
          perfil_id: string
          tipo: Database["public"]["Enums"]["tipo_maestro"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          desde?: string
          escuela_id?: string
          grupo_id?: string
          hasta?: string | null
          id?: string
          materia?: string | null
          perfil_id?: string
          tipo?: Database["public"]["Enums"]["tipo_maestro"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupo_maestros_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupo_maestros_grupo_fk"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "grupo_maestros_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos: {
        Row: {
          activo: boolean
          anio_cohorte: number
          ciclo_id: string | null
          created_at: string
          escuela_id: string
          id: string
          niveles: string[]
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          anio_cohorte: number
          ciclo_id?: string | null
          created_at?: string
          escuela_id: string
          id?: string
          niveles?: string[]
          nombre: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          anio_cohorte?: number
          ciclo_id?: string | null
          created_at?: string
          escuela_id?: string
          id?: string
          niveles?: string[]
          nombre?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupos_ciclo_fk"
            columns: ["ciclo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ciclos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "grupos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      informes_desarrollo: {
        Row: {
          anio_id: string | null
          autor_id: string | null
          compartido_en: string | null
          contenido: string
          created_at: string
          emitido_en: string | null
          escuela_id: string
          estado: Database["public"]["Enums"]["estado_informe"]
          fecha: string
          grupo_id: string | null
          grupo_nombre: string | null
          id: string
          nino_id: string
          reemplaza_a: string | null
          titulo: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          anio_id?: string | null
          autor_id?: string | null
          compartido_en?: string | null
          contenido?: string
          created_at?: string
          emitido_en?: string | null
          escuela_id: string
          estado?: Database["public"]["Enums"]["estado_informe"]
          fecha: string
          grupo_id?: string | null
          grupo_nombre?: string | null
          id?: string
          nino_id: string
          reemplaza_a?: string | null
          titulo: string
          updated_at?: string
          version?: number
        }
        Update: {
          anio_id?: string | null
          autor_id?: string | null
          compartido_en?: string | null
          contenido?: string
          created_at?: string
          emitido_en?: string | null
          escuela_id?: string
          estado?: Database["public"]["Enums"]["estado_informe"]
          fecha?: string
          grupo_id?: string | null
          grupo_nombre?: string | null
          id?: string
          nino_id?: string
          reemplaza_a?: string | null
          titulo?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "informes_desarrollo_anio_id_escuela_id_fkey"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "informes_desarrollo_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "informes_desarrollo_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "informes_desarrollo_grupo_id_escuela_id_fkey"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "informes_desarrollo_nino_id_escuela_id_fkey"
            columns: ["nino_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ninos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "informes_desarrollo_reemplaza_a_escuela_id_fkey"
            columns: ["reemplaza_a", "escuela_id"]
            isOneToOne: false
            referencedRelation: "informes_desarrollo"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      invitaciones: {
        Row: {
          aceptada_en: string | null
          aceptada_por: string | null
          creada_por: string | null
          created_at: string
          email: string | null
          escuela_id: string
          expira_en: string
          familia_id: string | null
          id: string
          revocada_en: string | null
          rol: Database["public"]["Enums"]["rol_escuela"]
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aceptada_en?: string | null
          aceptada_por?: string | null
          creada_por?: string | null
          created_at?: string
          email?: string | null
          escuela_id: string
          expira_en?: string
          familia_id?: string | null
          id?: string
          revocada_en?: string | null
          rol: Database["public"]["Enums"]["rol_escuela"]
          token_hash: string
          updated_at?: string
        }
        Update: {
          aceptada_en?: string | null
          aceptada_por?: string | null
          creada_por?: string | null
          created_at?: string
          email?: string | null
          escuela_id?: string
          expira_en?: string
          familia_id?: string | null
          id?: string
          revocada_en?: string | null
          rol?: Database["public"]["Enums"]["rol_escuela"]
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitaciones_aceptada_por_fkey"
            columns: ["aceptada_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitaciones_creada_por_fkey"
            columns: ["creada_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitaciones_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitaciones_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      membresias: {
        Row: {
          activa: boolean
          created_at: string
          desde: string
          escuela_id: string
          hasta: string | null
          id: string
          perfil_id: string
          rol: Database["public"]["Enums"]["rol_escuela"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          created_at?: string
          desde?: string
          escuela_id: string
          hasta?: string | null
          id?: string
          perfil_id: string
          rol: Database["public"]["Enums"]["rol_escuela"]
          updated_at?: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          desde?: string
          escuela_id?: string
          hasta?: string | null
          id?: string
          perfil_id?: string
          rol?: Database["public"]["Enums"]["rol_escuela"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membresias_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      minutas: {
        Row: {
          created_at: string
          dia_semana: number
          epoca_id: string
          escuela_id: string
          id: string
          notas: string | null
          plato: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia_semana: number
          epoca_id: string
          escuela_id: string
          id?: string
          notas?: string | null
          plato: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dia_semana?: number
          epoca_id?: string
          escuela_id?: string
          id?: string
          notas?: string | null
          plato?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "minutas_epoca_fk"
            columns: ["epoca_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "epocas"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "minutas_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      ninos: {
        Row: {
          apellidos: string
          created_at: string
          egreso: string | null
          escuela_id: string
          familia_id: string
          fecha_nacimiento: string
          grupo_id: string | null
          id: string
          ingreso: string | null
          nombre: string
          nombre_preferido: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apellidos: string
          created_at?: string
          egreso?: string | null
          escuela_id: string
          familia_id: string
          fecha_nacimiento: string
          grupo_id?: string | null
          id?: string
          ingreso?: string | null
          nombre: string
          nombre_preferido?: string | null
          updated_at?: string
        }
        Update: {
          apellidos?: string
          created_at?: string
          egreso?: string | null
          escuela_id?: string
          familia_id?: string
          fecha_nacimiento?: string
          grupo_id?: string | null
          id?: string
          ingreso?: string | null
          nombre?: string
          nombre_preferido?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ninos_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ninos_familia_fk"
            columns: ["familia_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "familias"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "ninos_grupo_fk"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      perfiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nombre_completo: string
          telefono: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nombre_completo: string
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nombre_completo?: string
          telefono?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ritmo_dias: {
        Row: {
          actividad: string | null
          alimento: string | null
          created_at: string
          dia_semana: number
          escuela_id: string
          id: string
          materias: string[]
          nota: string | null
          ritmo_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actividad?: string | null
          alimento?: string | null
          created_at?: string
          dia_semana: number
          escuela_id: string
          id?: string
          materias?: string[]
          nota?: string | null
          ritmo_id: string
          updated_at?: string
        }
        Update: {
          actividad?: string | null
          alimento?: string | null
          created_at?: string
          dia_semana?: number
          escuela_id?: string
          id?: string
          materias?: string[]
          nota?: string | null
          ritmo_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ritmo_dias_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ritmo_dias_ritmo_id_escuela_id_fkey"
            columns: ["ritmo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "ritmos_semanales"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      ritmos_semanales: {
        Row: {
          created_at: string
          escuela_id: string
          grupo_id: string
          id: string
          publicado_en: string | null
          publicado_por: string | null
          recordatorio: string | null
          semana: string
          tema: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escuela_id: string
          grupo_id: string
          id?: string
          publicado_en?: string | null
          publicado_por?: string | null
          recordatorio?: string | null
          semana: string
          tema?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          escuela_id?: string
          grupo_id?: string
          id?: string
          publicado_en?: string | null
          publicado_por?: string | null
          recordatorio?: string | null
          semana?: string
          tema?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ritmos_semanales_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ritmos_semanales_grupo_id_escuela_id_fkey"
            columns: ["grupo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "ritmos_semanales_publicado_por_fkey"
            columns: ["publicado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rondas_de_fichas: {
        Row: {
          created_at: string
          desde: string
          escuela_id: string
          id: string
          nombre: string
          plazo: string | null
          recordar_cada_dias: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desde: string
          escuela_id: string
          id?: string
          nombre: string
          plazo?: string | null
          recordar_cada_dias?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          desde?: string
          escuela_id?: string
          id?: string
          nombre?: string
          plazo?: string | null
          recordar_cada_dias?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rondas_de_fichas_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      textos_consentimiento: {
        Row: {
          created_at: string
          escuela_id: string
          id: string
          publicado_por: string | null
          texto: string
          tipo_id: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          escuela_id: string
          id?: string
          publicado_por?: string | null
          texto: string
          tipo_id: string
          updated_at?: string
          version: number
        }
        Update: {
          created_at?: string
          escuela_id?: string
          id?: string
          publicado_por?: string | null
          texto?: string
          tipo_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "textos_consentimiento_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "textos_consentimiento_publicado_por_fkey"
            columns: ["publicado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "textos_consentimiento_tipo_fk"
            columns: ["tipo_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "tipos_consentimiento"
            referencedColumns: ["id", "escuela_id"]
          },
        ]
      }
      tipos_consentimiento: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          efecto: string | null
          es_compromiso: boolean
          escuela_id: string
          id: string
          nombre: string
          orden: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          efecto?: string | null
          es_compromiso?: boolean
          escuela_id: string
          id?: string
          nombre: string
          orden?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          efecto?: string | null
          es_compromiso?: boolean
          escuela_id?: string
          id?: string
          nombre?: string
          orden?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tipos_consentimiento_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
      tramos_aporte: {
        Row: {
          anio_id: string
          created_at: string
          escuela_id: string
          horas_sugeridas: number | null
          id: string
          monto_sugerido: number | null
          nombre: string
          orden: number
        }
        ComputedFields: never
        Insert: {
          anio_id: string
          created_at?: string
          escuela_id: string
          horas_sugeridas?: number | null
          id?: string
          monto_sugerido?: number | null
          nombre: string
          orden?: number
        }
        Update: {
          anio_id?: string
          created_at?: string
          escuela_id?: string
          horas_sugeridas?: number | null
          id?: string
          monto_sugerido?: number | null
          nombre?: string
          orden?: number
        }
        Relationships: [
          {
            foreignKeyName: "tramos_anio_fk"
            columns: ["anio_id", "escuela_id"]
            isOneToOne: false
            referencedRelation: "anios_escolares"
            referencedColumns: ["id", "escuela_id"]
          },
          {
            foreignKeyName: "tramos_aporte_escuela_id_fkey"
            columns: ["escuela_id"]
            isOneToOne: false
            referencedRelation: "escuelas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aceptar_invitacion: { Args: { p_token: string }; Returns: string }
      activar_anio: { Args: { p_anio: string }; Returns: undefined }
      actualizar_mi_perfil: {
        Args: { p_nombre: string; p_telefono: string }
        Returns: undefined
      }
      actualizar_nino: {
        Args: {
          p_apellidos: string
          p_fecha_nacimiento: string
          p_grupo: string
          p_nino: string
          p_nombre: string
          p_nombre_preferido: string
        }
        Returns: undefined
      }
      anotar_cuidado: {
        Args: {
          p_clase: string
          p_descripcion: string
          p_hasta?: string
          p_nino: string
          p_que_hacer?: string
        }
        Returns: string
      }
      anotar_parentesco: {
        Args: { p_miembro: string; p_relacion: string }
        Returns: undefined
      }
      apoderados_de_familia: {
        Args: { p_familia: string }
        Returns: {
          miembro_id: string
          nombre_completo: string
          perfil_id: string
          principal: boolean
          relacion: string
          soy_yo: boolean
          telefono: string
          tiene_telefono: boolean
        }[]
      }
      asistente_abrir_consulta: {
        Args: { p_escuela: string; p_modelo?: string }
        Returns: {
          consulta: string
          motivo: string
        }[]
      }
      asistente_cerrar_consulta: {
        Args: {
          p_cache_escritura?: number
          p_cache_lectura?: number
          p_consulta: string
          p_entrada?: number
          p_estado: string
          p_salida?: number
        }
        Returns: boolean
      }
      asistente_disponible: { Args: { p_escuela: string }; Returns: boolean }
      avance_de_campanas: {
        Args: { p_escuela: string }
        Returns: {
          aportes: number
          campana_id: string
          dinero: number
          horas: number
        }[]
      }
      avance_de_fichas: {
        Args: { p_escuela: string }
        Returns: {
          consentimientos_por_responder: number
          cuidado_aplica: boolean
          familia_id: string
          ficha_al_dia: boolean
          ficha_confirmada_en: string
          ninos: Json
        }[]
      }
      companeros_de_curso: {
        Args: { p_escuela: string }
        Returns: {
          apellidos: string
          apoderados: string[]
          es_mio: boolean
          grupo_id: string
          nino_id: string
          nombre: string
        }[]
      }
      compartir_informe: { Args: { p_informe: string }; Returns: undefined }
      confirmar_cuidado: { Args: { p_nino: string }; Returns: undefined }
      confirmar_ficha_de_familia: {
        Args: { p_familia: string }
        Returns: string
      }
      contactos_de_escuela: {
        Args: { p_escuela: string }
        Returns: {
          email: string
          perfil_id: string
          telefono: string
        }[]
      }
      corregir_cuidado: {
        Args: {
          p_clase: string
          p_descripcion: string
          p_hasta?: string
          p_id: string
          p_que_hacer?: string
        }
        Returns: undefined
      }
      crear_escuela: {
        Args: {
          p_hemisferio?: string
          p_idioma?: string
          p_moneda?: string
          p_nombre: string
          p_pais?: string
          p_slug: string
          p_zona_horaria?: string
        }
        Returns: string
      }
      cuidado_de_familia: {
        Args: { p_familia: string }
        Returns: {
          antecedentes: Json
          confirmada_en: string
          confirmada_por: string
          consiente: boolean
          medio: string
          nino_id: string
          nombre: string
        }[]
      }
      dar_de_baja_familia: { Args: { p_familia: string }; Returns: undefined }
      egresar_nino: {
        Args: { p_fecha: string; p_nino: string }
        Returns: undefined
      }
      eliminar_borrador_de_informe: {
        Args: { p_informe: string }
        Returns: undefined
      }
      emergencia_de_grupo: {
        Args: { p_grupo: string }
        Returns: {
          apellidos: string
          apoderados: Json
          confirmada_en: string
          contactos: Json
          cuidado: Json
          nino_id: string
          nombre: string
        }[]
      }
      emitir_informe: { Args: { p_informe: string }; Returns: undefined }
      encender_asistente: {
        Args: { p_activo: boolean; p_escuela: string }
        Returns: undefined
      }
      entrar_a_demo: {
        Args: { p_papel: string; p_slug: string }
        Returns: {
          clave: string
          email: string
        }[]
      }
      exportar_escuela: { Args: { p_escuela: string }; Returns: Json }
      guardar_informe: {
        Args: {
          p_contenido: string
          p_fecha: string
          p_informe: string
          p_nino: string
          p_titulo: string
        }
        Returns: string
      }
      informes_de_grupo: {
        Args: { p_grupo: string }
        Returns: {
          autor: string
          es_mio: boolean
          estado: Database["public"]["Enums"]["estado_informe"]
          fecha: string
          id: string
          nino: string
          nino_id: string
          reemplazado: boolean
          titulo: string
          version: number
        }[]
      }
      informes_de_mis_hijos: {
        Args: { p_escuela: string }
        Returns: {
          autor: string
          fecha: string
          grupo: string
          id: string
          nino: string
          nino_id: string
          titulo: string
          version: number
          vigente: boolean
        }[]
      }
      latido: { Args: Record<PropertyKey, never>; Returns: boolean }
      leer_informe: {
        Args: { p_informe: string }
        Returns: {
          autor: string
          compartido_en: string
          contenido: string
          emitido_en: string
          escuela_id: string
          estado: Database["public"]["Enums"]["estado_informe"]
          fecha: string
          grupo: string
          id: string
          nino: string
          nino_id: string
          puedo_editar: boolean
          puedo_gestionar: boolean
          reemplaza_a: string
          reemplazado_por: string
          titulo: string
          version: number
        }[]
      }
      materializar_plantilla: {
        Args: { p_anio: string; p_plantilla: Json }
        Returns: undefined
      }
      mi_perfil: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          nombre_completo: string
          telefono: string
        }[]
      }
      ninos_de_escuela: {
        Args: { p_escuela: string }
        Returns: {
          apellidos: string
          familia_id: string
          fecha_nacimiento: string
          grupo_id: string
          id: string
          nombre: string
          nombre_preferido: string
        }[]
      }
      ninos_de_mi_familia: {
        Args: { p_escuela: string }
        Returns: {
          grupo_id: string
          id: string
          nombre: string
        }[]
      }
      ninos_de_mi_grupo: {
        Args: { p_grupo: string }
        Returns: {
          apellidos: string
          id: string
          nombre: string
        }[]
      }
      ninos_egresados: {
        Args: { p_escuela: string }
        Returns: {
          apellidos: string
          egreso: string
          familia_activa: boolean
          familia_id: string
          familia_nombre: string
          id: string
          nombre: string
        }[]
      }
      nueva_version_de_informe: { Args: { p_informe: string }; Returns: string }
      perfil_de_nino: {
        Args: { p_nino: string }
        Returns: {
          administra: boolean
          apellidos: string
          egreso: string
          es_colegio: boolean
          es_equipo: boolean
          es_mi_familia: boolean
          familia_id: string
          familia_nombre: string
          fecha_nacimiento: string
          grupo_id: string
          grupo_nombre: string
          ingreso: string
          le_ensena: boolean
          nino_id: string
          nombre: string
          ve_familias: boolean
        }[]
      }
      plataforma_admin_agregar: {
        Args: { p_perfil: string }
        Returns: undefined
      }
      plataforma_admin_quitar: {
        Args: { p_perfil: string }
        Returns: undefined
      }
      plataforma_asignar_rol: {
        Args: {
          p_escuela: string
          p_perfil: string
          p_rol: Database["public"]["Enums"]["rol_escuela"]
        }
        Returns: undefined
      }
      plataforma_bitacora: {
        Args: { p_limite?: number }
        Returns: {
          actor: string
          escuela: string
          ocurrido_en: string
          operacion: string
          tabla: string
        }[]
      }
      plataforma_escuelas: {
        Args: Record<PropertyKey, never>
        Returns: {
          activa: boolean
          creada: string
          familias: number
          grupos: number
          id: string
          miembros: number
          ninos: number
          nombre: string
          pais: string
          slug: string
          soy_miembro: boolean
        }[]
      }
      plataforma_estado_escuela: {
        Args: { p_activa: boolean; p_escuela: string }
        Returns: undefined
      }
      plataforma_personas: {
        Args: Record<PropertyKey, never>
        Returns: {
          creada: string
          email: string
          es_admin: boolean
          membresias: Json
          motivo: string
          nombre: string
          perfil_id: string
          suspendida: boolean
          ultimo_ingreso: string
        }[]
      }
      plataforma_quitar_rol: {
        Args: { p_membresia: string }
        Returns: undefined
      }
      plataforma_reactivar: { Args: { p_perfil: string }; Returns: undefined }
      plataforma_suspender: {
        Args: { p_motivo?: string; p_perfil: string }
        Returns: undefined
      }
      quitar_cuidado: { Args: { p_id: string }; Returns: undefined }
      quitar_de_familia: { Args: { p_miembro: string }; Returns: undefined }
      reactivar_familia: { Args: { p_familia: string }; Returns: undefined }
      recordar_fichas: { Args: { p_escuela: string }; Returns: number }
      registrar_consentimiento_en_papel: {
        Args: {
          p_familia: string
          p_fecha: string
          p_otorgado: boolean
          p_tipo: string
        }
        Returns: undefined
      }
      reincorporar_nino: { Args: { p_nino: string }; Returns: undefined }
      responder_consentimiento: {
        Args: { p_familia: string; p_otorgado: boolean; p_tipo: string }
        Returns: undefined
      }
      resumen_economico: {
        Args: { p_anio: string }
        Returns: {
          aportado_dinero: number
          aportado_horas: number
          comprometido_dinero: number
          comprometido_horas: number
          familias_al_dia: number
          familias_con_acuerdo: number
          horas_por_confirmar: number
          periodo: string
        }[]
      }
      ronda_de_fichas_vigente: {
        Args: { p_escuela: string }
        Returns: {
          cuenta_desde: string
          desde: string
          id: string
          nombre: string
          plazo: string
        }[]
      }
      soy_admin_plataforma: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      sumar_familia: {
        Args: {
          p_email?: string
          p_escuela: string
          p_ninos: Json
          p_nombre: string
          p_token_hash: string
        }
        Returns: string
      }
      sumar_nino: {
        Args: {
          p_apellidos: string
          p_familia: string
          p_fecha_nacimiento: string
          p_grupo?: string
          p_nombre: string
        }
        Returns: string
      }
      tarea_correos_marcar: {
        Args: {
          p_clave: string
          p_enviado: boolean
          p_error?: string
          p_id: string
        }
        Returns: undefined
      }
      tarea_correos_tomar: {
        Args: { p_clave: string; p_limite?: number }
        Returns: {
          datos: Json
          escuela: string
          id: string
          idioma: string
          motivo: string
          nombre: string
          para: string
          slug: string
        }[]
      }
      tarea_recordatorios: { Args: { p_clave: string }; Returns: number }
      uso_del_asistente: {
        Args: { p_escuela: string }
        Returns: {
          consultas: number
          personas: number
          tokens_cache_escritura: number
          tokens_cache_lectura: number
          tokens_entrada: number
          tokens_salida: number
        }[]
      }
      ver_invitacion: {
        Args: { p_token: string }
        Returns: {
          correo_coincide: boolean
          escuela_nombre: string
          escuela_slug: string
          estado: string
          familia_nombre: string
          requiere_correo: boolean
          rol: Database["public"]["Enums"]["rol_escuela"]
        }[]
      }
      vistas_de_demo: {
        Args: Record<PropertyKey, never>
        Returns: {
          descripcion: string
          escuela_nombre: string
          escuela_slug: string
          etiqueta: string
          papel: string
        }[]
      }
    }
    Enums: {
      estado_aporte: "registrado" | "confirmado" | "anulado"
      estado_informe: "borrador" | "en_revision" | "emitido" | "compartido"
      modalidad_ciclo: "jardin" | "escolar"
      moneda_aporte: "dinero" | "horas"
      rol_escuela:
        | "administracion"
        | "colegio_maestros"
        | "maestro_guia"
        | "maestro_especialidad"
        | "comision"
        | "familia"
        | "admin_master"
        | "gestion"
        | "secretaria"
      tipo_evento:
        | "jornada"
        | "asamblea"
        | "encuentro_1a1"
        | "taller"
        | "reunion_comision"
        | "festividad"
        | "otro"
      tipo_maestro: "guia" | "especialidad" | "curso" | "reemplazo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      estado_aporte: ["registrado", "confirmado", "anulado"],
      estado_informe: ["borrador", "en_revision", "emitido", "compartido"],
      modalidad_ciclo: ["jardin", "escolar"],
      moneda_aporte: ["dinero", "horas"],
      rol_escuela: [
        "administracion",
        "colegio_maestros",
        "maestro_guia",
        "maestro_especialidad",
        "comision",
        "familia",
        "admin_master",
        "gestion",
        "secretaria",
      ],
      tipo_evento: [
        "jornada",
        "asamblea",
        "encuentro_1a1",
        "taller",
        "reunion_comision",
        "festividad",
        "otro",
      ],
      tipo_maestro: ["guia", "especialidad", "curso", "reemplazo"],
    },
  },
} as const
