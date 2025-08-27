import { Injectable } from '@angular/core';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { AreaTrabajo } from '../model/AreaTrabajo.model';
import { CicloVida } from '../model/CicloVida.model';
import { PoblacionCondicion } from '../model/PoblacionCondicion.model';
import { PoblacionGrupo } from '../model/PoblacionGrupo.model';
import { formatDate } from '@angular/common';

(pdfMake as any).vfs = pdfFonts.vfs;

@Injectable({ providedIn: 'root' })
export class PdfExtensionService {
    constructor() { }

    async convertirImagenBase64(path: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.src = path;

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            };

            img.onerror = reject;
        });
    }
    convertImageToBase64(): Promise<string> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.src = 'assets/Imagenes/Universidad-de-la-amazonia.png';

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;

                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0);

                const dataURL = canvas.toDataURL('image/png');
                resolve(dataURL);
            };

            img.onerror = (error) => {
                reject(error);
            };
        });
    }

    async generarPDFDesdeDatos(datos: any, descargar: boolean = true, opciones?: { incluirResultados?: boolean }
    ): Promise<void> {
        const logoAmazonia = await this.convertImageToBase64();

        const docDefinition: any = {
            content: [],
            styles: {
                header: { fontSize: 11, bold: true, margin: [0, 7, 0, 7] },
                tableHeader: { bold: true, fillColor: '#eeeeee' },
                small: { fontSize: 9 },
                listItem: { margin: [0, 2, 0, 2] },
            },
        };
        type AreaTrabajoPDF = {
            id: number;
            nombre: string;
        };
        const areasTrabajoPDF: AreaTrabajoPDF[] = datos.areasTrabajo.map(
            (a: AreaTrabajo) => ({
                id: a.idAreaTrabajo,
                nombre: a.nombre
            })
        );
        type CicloVidaPDF = {
            id: number;
            nombre: string;
        };
        const ciclosVidaPDF: CicloVidaPDF[] = datos.ciclosVida.map((c: CicloVida) => ({
            id: c.idCicloVida,
            nombre: c.nombre
        }));

        type CondicionPoblacionPDF = {
            id: number;
            nombre: string;
        };
        const condicionesPDF: CondicionPoblacionPDF[] = datos.poblacionCondicion.map((c: PoblacionCondicion) => ({
            id: c.idPoblacion,
            nombre: c.nombre
        }));

        type GrupoPoblacionalPDF = {
            id: number;
            nombre: string;
        };
        const gruposPDF: GrupoPoblacionalPDF[] = datos.gruposPoblacionales.map((g: PoblacionGrupo) => ({
            id: g.idGrupo,
            nombre: g.nombre
        }));

        const chunkArray = <T>(arr: T[], size: number): T[][] => {
            const result: T[][] = [];
            for (let i = 0; i < arr.length; i += size) {
                result.push(arr.slice(i, i + size));
            }
            return result;
        };
        interface Actividad {
            descripcion: string;
            semanas: boolean[];
        }

        interface Meta {
            descripcion: string;
            actividades: Actividad[];
        }

        interface Objetivo {
            descripcion: string;
            metas: Meta[];
        }
        function seccionCaja(
            numero: number | string,
            titulo: string,
            contenido: any
        ) {
            return {
                table: {
                    widths: [40, '*'],
                    body: [
                        [
                            { text: `${numero}.`, bold: true, alignment: 'center',  fontSize: 9 },
                            { text: titulo.toUpperCase(), bold: true, alignment: 'center' ,  fontSize: 9 }
                        ],
                        [
                            {
                                colSpan: 2,
                                fontSize: 9,
                                stack: Array.isArray(contenido) ? contenido : [contenido],
                                alignment: 'left',
                                margin: [6, 6, 6, 6]
                            },
                            {}
                        ]
                    ]
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 2,
                    paddingBottom: () => 2,
                    paddingLeft: () => 2,
                    paddingRight: () => 2
                },
                margin: [0, 10, 0, 10]
            };
        }

        const calcularDuracion = (fechaInicio: string, fechaFin: string): string => {
            const inicio = new Date(fechaInicio);
            const fin = new Date(fechaFin);
            if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) return 'N/D';

            const msDiff = fin.getTime() - inicio.getTime();
            const diasTotales = Math.floor(msDiff / (1000 * 60 * 60 * 24));

            const meses = Math.floor(diasTotales / 30);
            const dias = diasTotales % 30;

            if (meses === 0) return `${dias} días`;
            if (dias === 0) return `${meses} meses`;
            return `${meses} meses y ${dias} días`;
        };
        function buildHeaderTable(opciones: { incluirResultados?: boolean } | undefined, logoAmazonia: string) {
            const conResultados = !!opciones?.incluirResultados;

            if (conResultados) {
                return {
                    table: {
                        widths: ['auto', '*', 'auto', 'auto'],
                        body: [
                            [
                                {
                                    image: logoAmazonia,
                                    width: 60,
                                    rowSpan: 2,
                                    alignment: 'center',
                                    border: [true, true, true, true],
                                    margin: [5, 5, 5, 5]
                                },
                                {
                                    text: 'FORMATO PRESENTACIÓN INFORMES PROYECTOS DE EXTENSIÓN',
                                    colSpan: 3,
                                    alignment: 'center',
                                    bold: true,
                                    fontSize: 10,
                                    border: [true, true, true, true]
                                }, {}, {}
                            ],
                            [
                                {
                                    text: 'CÓDIGO:\nFO-M-EP-01-05',
                                    alignment: 'center',
                                    fontSize: 9,
                                    border: [true, true, true, true]
                                },
                                {
                                    text: 'VERSIÓN:\n1',
                                    alignment: 'center',
                                    fontSize: 9,
                                    border: [true, true, true, true]
                                },
                                {
                                    text: 'FECHA:\n2016-09-13',
                                    alignment: 'center',
                                    fontSize: 9,
                                    border: [true, true, true, true]
                                },
                                {
                                    text: 'PÁGINA:\n1',
                                    alignment: 'center',
                                    fontSize: 9,
                                    border: [true, true, true, true]
                                }
                            ]
                        ]
                    },
                    layout: {
                        hLineWidth: () => 1,
                        vLineWidth: () => 1,
                        hLineColor: () => 'black',
                        vLineColor: () => 'black',
                        paddingTop: () => 4,
                        paddingBottom: () => 4,
                        paddingLeft: () => 4,
                        paddingRight: () => 4
                    },
                    margin: [0, 0, 0, 10]
                };
            }

            return {
                table: {
                    widths: ['auto', '*', 'auto', 'auto'],
                    body: [
                        [
                            {
                                image: logoAmazonia,
                                width: 60,
                                rowSpan: 2,
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [5, 5, 5, 5]
                            },
                            {
                                text: 'FORMATO PRESENTACIÓN DE PROYECTOS DE EXTENSIÓN Y/O PROYECCIÓN SOCIAL',
                                colSpan: 3,
                                alignment: 'center',
                                bold: true,
                                fontSize: 10,
                                border: [true, true, true, true]
                            }, {}, {}
                        ],
                        [
                            {
                                text: 'CÓDIGO:\nFO-M-EP-01-01',
                                alignment: 'center',
                                fontSize: 9,
                                border: [true, true, true, true]
                            },
                            {
                                text: 'VERSIÓN:\n2',
                                alignment: 'center',
                                fontSize: 9,
                                border: [true, true, true, true]
                            },
                            {
                                text: 'FECHA:\n2016-02-02',
                                alignment: 'center',
                                fontSize: 9,
                                border: [true, true, true, true]
                            },
                            {
                                text: 'PÁGINA:\n1',
                                alignment: 'center',
                                fontSize: 9,
                                border: [true, true, true, true]
                            }
                        ]
                    ]
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 4,
                    paddingBottom: () => 4,
                    paddingLeft: () => 4,
                    paddingRight: () => 4
                },
                margin: [0, 0, 0, 10]
            };
        }

        const buildCronogramaTable = () => {
            const header1 = [
                { text: 'CONCEPTO', colSpan: 3, alignment: 'center', fontSize: 10, bold: false, fillColor: '#f2f2f2', border: [true, true, true, true] }, {}, {},
                { text: 'PERIODO 1', colSpan: 4, alignment: 'center', fontSize: 10, bold: false, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
                { text: 'PERIODO 2', colSpan: 4, alignment: 'center', fontSize: 10, bold: false, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
                { text: 'PERIODO 3', colSpan: 4, alignment: 'center', fontSize: 10, bold: false, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
                { text: 'PERIODO 4', colSpan: 4, alignment: 'center', fontSize: 10, bold: false, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {}
            ];

            const header2 = [
                {}, {}, {},
                ...Array(16).fill({ text: '', border: [true, true, true, true] })
            ];

            const body: any[] = [
                [
                    {
                        text: '3. CRONOGRAMA DE ACTIVIDADES',
                        colSpan: 19,
                        alignment: 'center',
                        bold: true,
                        fontSize: 9,
                        margin: [0, 4, 0, 2],
                        border: [true, true, true, true],
                        fillColor: '#ffffff'
                    },
                    ...Array(18).fill({})
                ],
                header1
            ];
            body.push([
                { text: `Objetivo general: ${datos.cronograma.objetivoGeneral || ''}`, fontSize: 7, colSpan: 3, bold: true, margin: [2, 2, 0, 2], border: [true, true, true, true] }, {}, {},
                ...Array(16).fill({ text: '', border: [true, true, true, true] })
            ]);

            datos.cronograma.objetivosEspecificos.forEach((obj: Objetivo, i: number) => {
                body.push([
                    { text: `Objetivo específico ${i + 1}: ${obj.descripcion || ''}`, colSpan: 3, fontSize: 7, margin: [3, 2, 0, 2], border: [true, true, true, true] }, {}, {},
                    ...Array(16).fill({ text: '', border: [true, true, true, true] })
                ]);

                obj.metas.forEach((meta: Meta, j) => {
                    body.push([
                        { text: `Meta ${j + 1}: ${meta.descripcion || ''}`, colSpan: 3, margin: [6, 2, 0, 2], fontSize: 7, border: [true, true, true, true] }, {}, {},
                        ...Array(16).fill({ text: '', border: [true, true, true, true] })
                    ]);

                    meta.actividades.forEach((act: Actividad, k) => {
                        const fila = [
                            { text: '', border: [true, true, false, true] },
                            { text: '', border: [false, true, false, true] },
                            { text: `Actividad ${k + 1}: ${act.descripcion || ''}`, fontSize: 7, margin: [8, 2, 0, 2], border: [false, true, true, true] },
                            ...act.semanas.map((s: boolean) => ({
                                text: s ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true]
                            }))
                        ];
                        body.push(fila);
                    });
                });
            });
            return body;
        };
        function seccionTitulo(numero: number | string, titulo: string) {
            return {
                table: {
                    widths: [40, '*'],
                    body: [[
                        { text: `${numero}.`, bold: true, alignment: 'center' },
                        { text: titulo.toUpperCase(), bold: true, alignment: 'center', fontSize: 10, }
                    ]]
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 4,
                    paddingBottom: () => 4,
                    paddingLeft: () => 0,
                    paddingRight: () => 0
                },
                margin: [0, 10, 0, 6]
            };
        }

        const { proyecto, integrantes, semestres, dependencias, proyectoIndicadores, cronograma, cronogramaDto, referencias, anexosTexto, archivos } = datos;
        const header = buildHeaderTable(opciones, logoAmazonia);
        docDefinition.content.push(header);

        docDefinition.content.push(

            {
                table: {
                    widths: ['50%', '50%'],
                    body: [
                        [
                            { text: '1. INFORMACIÓN GENERAL', bold: true, alignment: 'center', fontSize: 11, colSpan: 2, border: [true, true, true, true], margin: [0, 2, 0, 2] },
                            {}
                        ],
                        [
                            {
                                text: `1.1 Fecha de presentación: ${datos.proyecto.fechaPresentacion ? new Date(datos.proyecto.fechaPresentacion).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' }) : 'N/D'}`,
                                fontSize: 9,
                                colSpan: 2,
                                border: [true, true, true, true]
                            },
                            {}
                        ],
                        [
                            { text: `1.2 Nombre del proyecto: ${datos.proyecto.nombreProyecto ?? 'N/D'}`, fontSize: 9, colSpan: 2, border: [true, true, true, true] },
                            {}
                        ],
                        [
                            { text: `1.3 Nombre del Grupo de Extensión: ${datos.grupoActual?.titulo ?? 'N/D'}`, fontSize: 9, colSpan: 2, border: [true, true, true, true] },
                            {}
                        ],
                        [
                            {
                                text:
                                    '1.4 Coordinador (s):\n' +
                                    `1.4.1 Nombres y apellidos: ${datos.coordinadorActual?.nombreCompleto ?? 'N/D'}\n` +
                                    `1.4.2 Núm. de Cédula: ${datos.coordinadorActual?.documento ?? 'N/D'}\n` +
                                    `1.4.3 Teléfono de contacto: ${datos.correoCoordinador ?? 'N/D'}\n` +
                                    `1.4.4 Correo Electrónico: ${datos.telefonoCoordinador ?? 'N/D'}`,
                                colSpan: 2,
                                fontSize: 9,
                                border: [true, true, true, true],
                                margin: [2, 2, 2, 2]
                            },
                            {}
                        ]
                    ]
                },
                margin: [0, 5, 0, 0],
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 5,
                    paddingBottom: () => 5,
                    paddingLeft: () => 5,
                    paddingRight: () => 5
                }
            },
            {
                table: {
                    widths: ['100%'],
                    body: [
                        [
                            {
                                text: '1.5 Integrantes',
                                bold: true,
                                fontSize: 11,
                                border: [true, true, true, true],
                                margin: [5, 5, 0, 5]
                            }
                        ]
                    ]
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 5,
                    paddingBottom: () => 5,
                    paddingLeft: () => 5,
                    paddingRight: () => 5
                }
            },

        );
        docDefinition.content.push({
            table: {
                headerRows: 1,
                widths: ['auto', '*', '*', 'auto'],
                body: [
                    [
                        { text: 'Identificación', bold: true, alignment: 'center', fontSize: 10 },
                        { text: 'Nombre', bold: true, alignment: 'center', fontSize: 10 },
                        { text: 'Vinculación', bold: true, alignment: 'center', fontSize: 10 },
                        { text: 'Semestre', bold: true, alignment: 'center', fontSize: 10 }
                    ],
                    ...integrantes.map((i: any) => [
                        {
                            text: i.documentoIdentidad || 'N/A',
                            alignment: 'center',
                            fontSize: 8,
                            margin: [0, 3, 0, 3]
                        },
                        {
                            text: i.nombreCompleto || 'N/A',
                            alignment: 'center',
                            fontSize: 8,
                            margin: [0, 3, 0, 3]
                        },
                        {
                            text: i.tipoVinculacion || 'N/A',
                            alignment: 'center',
                            fontSize: 8,
                            margin: [0, 3, 0, 3]
                        },
                        {
                            text: semestres[i.documentoIdentidad] ? `${semestres[i.documentoIdentidad]}°` : 'N/A',
                            alignment: 'center',
                            fontSize: 8,
                            margin: [0, 3, 0, 3]
                        }
                    ])
                ]
            },
            layout: {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 10, 0, 10]
        });
        docDefinition.content.push({
            table: {
                widths: ['*', '*', '*'],
                body: [
                    [
                        {
                            text: '1.6 Facultad, Programa, departamento o unidad de apoyo responsable:',
                            bold: false,
                            fontSize: 10,
                            colSpan: 3,
                            border: [true, true, true, true],
                            margin: [3, 3, 0, 3]
                        },
                        {}, {}
                    ],
                    [
                        { text: 'Dependencia', bold: true, fontSize: 9, border: [true, true, true, true] },
                        { text: 'Facultad', bold: true, fontSize: 9, border: [true, true, true, true] },
                        { text: 'Programa Académico', fontSize: 9, bold: true, border: [true, true, true, true] }
                    ],
                    ...dependencias.map((dep: { programa: string; dependencia: any; }) => {
                        const tienePrograma = !!dep.programa && dep.programa !== 'N/D';
                        return [
                            { text: !tienePrograma ? (dep.dependencia ?? 'N/D') : 'N/D', fontSize: 9, border: [true, true, true, true] },
                            { text: tienePrograma ? (dep.dependencia ?? 'N/D') : 'N/D', fontSize: 9, border: [true, true, true, true] },
                            { text: tienePrograma ? (dep.programa ?? 'N/D') : 'N/D', fontSize: 9, border: [true, true, true, true] }
                        ];
                    })
                ]
            },
            layout: {
                hLineWidth: () => 1,
                vLineWidth: () => 1,
                hLineColor: () => 'black',
                vLineColor: () => 'black',
                paddingTop: () => 5,
                paddingBottom: () => 5,
                paddingLeft: () => 5,
                paddingRight: () => 5
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                widths: ['50%', '50%'],
                body: [
                    [
                        {
                            text: '1.7 Duración:',
                            bold: true,
                            colSpan: 2,
                            fontSize: 11,
                            border: [true, true, true, true],
                            margin: [2, 2, 0, 2]
                        },
                        {
                            text: datos.proyecto?.fechaInicio && datos.proyecto?.fechaFin
                                ? calcularDuracion(datos.proyecto.fechaInicio, datos.proyecto.fechaFin)
                                : 'N/D',
                            fontSize: 9,
                            border: [true, true, true, true],
                            alignment: 'left'
                        }

                    ],
                    [
                        {
                            text: '1.7.1 Fecha de inicio:',
                            bold: true, fontSize: 11,
                            border: [true, true, true, true]
                        },
                        {
                            text: datos.proyecto?.fechaInicio ? (new Date(datos.proyecto.fechaInicio)).toLocaleDateString() : 'N/D',
                            border: [true, true, true, true],
                            fontSize: 9
                        }
                    ],
                    [
                        {
                            text: '1.7.2 Fecha de culminación:',
                            bold: true, fontSize: 11,
                            border: [true, true, true, true]
                        },
                        {
                            text: datos.proyecto?.fechaFin ? (new Date(datos.proyecto.fechaFin)).toLocaleDateString() : 'N/D',
                            border: [true, true, true, true], fontSize: 9
                        }
                    ]
                ]
            },
            layout: {
                hLineWidth: () => 1,
                vLineWidth: () => 1,
                hLineColor: () => 'black',
                vLineColor: () => 'black',
                paddingTop: () => 5,
                paddingBottom: () => 5,
                paddingLeft: () => 5,
                paddingRight: () => 5
            },
            margin: [0, 0, 0, 10]
        });

        docDefinition.content.push({
            table: {
                widths: ['100%'],
                body: [
                    [
                        {
                            text: '2.  DESCRIPCIÓN',
                            bold: true, fontSize: 11,
                            alignment: 'center',
                            border: [true, true, true, true],
                            margin: [0, 4, 0, 4]
                        }
                    ],
                    [
                        {
                            text: `2.1 Planteamiento del problema (Máximo una cuartilla):\n${datos.proyecto?.planteamientoProblema ?? 'N/D'}`,
                            border: [true, true, true, true],
                            margin: [3, 3, 3, 3], fontSize: 9
                        }
                    ],
                    [
                        {
                            text: `2.2 Justificación (Máximo una cuartilla):\n${datos.proyecto?.justificacion ?? 'N/D'}`,
                            border: [true, true, true, true],
                            margin: [3, 3, 3, 3], fontSize: 9
                        }
                    ],
                    [
                        {
                            text:
                                `2.3 Objetivos\n` +
                                `   2.3.1 general:\n    ${datos.proyecto?.objetivoGeneral ?? 'N/D'}\n\n` +
                                `   2.3.2 específicos:\n${datos.cronograma?.objetivosEspecificos?.length > 0
                                    ? datos.cronograma.objetivosEspecificos.map((o: any, i: number) => `      ${i + 1}. ${o.descripcion}`).join('\n')
                                    : '      No definidos'
                                }`,
                            border: [true, true, true, true],
                            margin: [3, 3, 3, 3], fontSize: 9
                        }
                    ],
                    [
                        {
                            text: `2.4 Población Dirigida:\n${datos.proyecto?.poblacionDirigida ?? 'N/D'}`,
                            border: [true, true, true, true],
                            margin: [3, 3, 3, 3], fontSize: 9
                        }
                    ],

                ]
            },
            layout: {
                hLineWidth: () => 0.8,
                vLineWidth: () => 0.8
            },
            margin: [0, 0, 0, 10]
        });
        docDefinition.content.push({
            table: {
                widths: ['*', 20, '*', 20],
                body: [
                    [
                        {
                            text: '2.5 Indicadores de cobertura:',
                            colSpan: 4,
                            bold: true, fontSize: 11,
                            border: [true, true, true, true],
                            margin: [3, 3, 3, 3]
                        }, {}, {}, {}
                    ],
                    [
                        {
                            text: 'Áreas de trabajo (Seleccione con una X)',
                            colSpan: 4,
                            bold: true,
                            border: [true, true, true, true],
                            margin: [5, 4, 0, 4], fontSize: 9
                        }, {}, {}, {}
                    ],
                    ...chunkArray<AreaTrabajoPDF>(areasTrabajoPDF, 2).map((par) => {
                        if (par.length === 1) {
                            par.push({ id: -1, nombre: '' });
                        }

                        return [
                            {
                                text: par[0].nombre || '',
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.areasSeleccionadas.includes(par[0].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            },
                            {
                                text: par[1]?.nombre || '',
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: par[1] && datos.areasSeleccionadas.includes(par[1].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            }
                        ];
                    })
                ]
            },
            layout: {
                hLineWidth: () => 0.8,
                vLineWidth: () => 0.8,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                widths: ['*', 20, '*', 20],
                body: [
                    [
                        {
                            text: 'Población por ciclo vital (Seleccione con una X)',
                            colSpan: 4,
                            bold: true,
                            border: [true, true, true, true],
                            margin: [5, 4, 0, 4], fontSize: 9
                        }, {}, {}, {}
                    ],
                    ...chunkArray<CicloVidaPDF>(ciclosVidaPDF, 2).map(par => {
                        if (par.length === 1) par.push({ nombre: '', id: -1 });
                        return [
                            {
                                text: par[0].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.ciclosVidaSeleccionado.includes(par[0].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            },
                            {
                                text: par[1].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.ciclosVidaSeleccionado.includes(par[1].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            }
                        ];
                    })
                ]
            },
            layout: {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                widths: ['*', 20, '*', 20],
                body: [
                    [
                        {
                            text: 'Población por condición (Seleccione con una X)',
                            colSpan: 4,
                            bold: true,
                            border: [true, true, true, true],
                            margin: [5, 4, 0, 4], fontSize: 9
                        }, {}, {}, {}
                    ],
                    ...chunkArray<CondicionPoblacionPDF>(condicionesPDF, 2).map(par => {
                        if (par.length === 1) par.push({ nombre: '', id: -1 });
                        return [
                            {
                                text: par[0].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.poblacionCondicionSeleccionado.includes(par[0].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            },
                            {
                                text: par[1].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.poblacionCondicionSeleccionado.includes(par[1].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            }
                        ];
                    })
                ]
            },
            layout: {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                widths: ['*', 20, '*', 20],
                body: [
                    [
                        {
                            text: 'Grupos poblacionales (Seleccione con una X)',
                            colSpan: 4,
                            bold: true,
                            border: [true, true, true, true],
                            margin: [5, 4, 0, 4], fontSize: 9
                        }, {}, {}, {}
                    ],
                    ...chunkArray<GrupoPoblacionalPDF>(gruposPDF, 2).map(par => {
                        if (par.length === 1) par.push({ nombre: '', id: -1 });
                        return [
                            {
                                text: par[0].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.gruposPoblacionalesSeleccionado.includes(par[0].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            },
                            {
                                text: par[1].nombre,
                                border: [true, true, true, true],
                                margin: [3, 2, 3, 2], fontSize: 9
                            },
                            {
                                text: datos.gruposPoblacionalesSeleccionado.includes(par[1].id) ? 'X' : '',
                                alignment: 'center',
                                border: [true, true, true, true],
                                margin: [0, 6, 0, 6], fontSize: 9
                            }
                        ];
                    })
                ]
            },
            layout: {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                widths: ['*'],
                body: [
                    [
                        {
                            text: [
                                { text: '2.6 Metodología:\n', bold: true },
                                { text: datos.proyecto.metodologia || '' }
                            ],
                            preserveLeadingSpaces: true,
                            preserveLineBreaks: true,
                            margin: [3, 6, 3, 2],
                            border: [true, true, true, true], fontSize: 9
                        }
                    ],
                    [
                        {
                            text: [
                                { text: '2.7 Componente Innovador:\n', bold: true },
                                { text: datos.proyecto.componenteInnovador || '' }
                            ],
                            preserveLeadingSpaces: true,
                            preserveLineBreaks: true,
                            margin: [3, 6, 3, 2],
                            border: [true, true, true, true], fontSize: 9
                        }
                    ],
                    [
                        {
                            text: [
                                { text: '2.8 Resultados esperados:\n', bold: true },
                                { text: datos.proyecto.resultadoAcciones3_1 || '' }
                            ],
                            preserveLeadingSpaces: true,
                            preserveLineBreaks: true,
                            margin: [3, 6, 3, 2],
                            border: [true, true, true, true], fontSize: 9
                        }
                    ]
                ]
            },
            layout: {
                hLineWidth: () => 0.8,
                vLineWidth: () => 0.8
            },
            margin: [0, 20, 0, 20]
        });
        if (!opciones?.incluirResultados) {
            docDefinition.content.push({
                table: {
                    headerRows: 2,
                    widths: [15, 15, 100, ...Array(16).fill(13)],
                    body: buildCronogramaTable(),
                    fontSize: 9
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 4,
                    paddingBottom: () => 4,
                    paddingLeft: () => 4,
                    paddingRight: () => 4
                },
                margin: [0, 0, 0, 0]
            });
        }

        docDefinition.content.push({
            table: {
                widths: ['*'],
                body: [
                    [
                        {
                            text: 'Presupuesto',
                            style: 'header',
                            fontSize: 9,
                            bold: true,
                            border: [true, true, true, true],
                            alignment: 'center',
                            margin: [0, 4, 0, 4]
                        }
                    ],
                    [
                        {
                            text: '4.1 Costo del programa, proyecto o actividad.',
                            bold: true,
                            border: [true, true, true, true],
                            margin: [3, 4, 0, 4],
                            fontSize: 9
                        }
                    ]
                ]
            },
            layout: {
                hLineWidth: () => 1,
                vLineWidth: () => 1,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        docDefinition.content.push({
            table: {
                headerRows: 1,
                widths: ['*', 'auto', '*', 'auto', 'auto'],
                body: [
                    ['Producto', 'Cantidad', 'Unidad', 'Valor Unitario', 'Total'],
                    ...cronogramaDto.presupuestoProductos.map((p: any) => [
                        p.nombre,
                        p.cantidad,
                        p.nombreUnidad,
                        this.formatearCOP(p.valorUnitario),
                        this.formatearCOP(p.cantidad * p.valorUnitario)
                    ]),
                    [
                        { colSpan: 4, text: 'Total General:', alignment: 'right', bold: true },
                        {}, {}, {},
                        this.formatearCOP(
                            cronogramaDto.presupuestoProductos.reduce(
                                (sum: number, p: any) => sum + p.valorUnitario * p.cantidad,
                                0
                            )
                        )
                    ]
                ]
            },
            fontSize: 9,
            layout: {
                hLineWidth: () => 1,
                vLineWidth: () => 1,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });

        docDefinition.content.push({
            style: 'tableExample',
            table: {
                widths: ['*', 100],
                body: [
                    [
                        {
                            text: 'Fuentes de Financiación',
                            colSpan: 2,
                            style: 'header',
                            fontSize: 9,
                            bold: true,
                            border: [true, true, true, true],
                            alignment: 'center',
                            margin: [0, 4, 0, 4]
                        },
                        {}
                    ],
                    [
                        {
                            text: 'Entidad o Dependencia',
                            bold: true,
                            fontSize: 9,
                            border: [true, true, true, true]
                        },
                        {
                            text: 'Valor',
                            bold: true,
                            alignment: 'right',
                            fontSize: 9,
                            border: [true, true, true, true]
                        }
                    ],
                    ...cronogramaDto.fuentesFinanciacion.map((f: any) => [
                        {
                            text: f.entidad,
                            fontSize: 9,
                            border: [true, true, true, true]
                        },
                        {
                            text: this.formatearCOP(f.valor),
                            alignment: 'right',
                            fontSize: 9,
                            border: [true, true, true, true]
                        }
                    ]),
                    [
                        {
                            text: 'TOTAL',
                            bold: true,
                            fontSize: 9,
                            border: [true, true, true, true]
                        },
                        {
                            text: this.formatearCOP(
                                cronogramaDto.fuentesFinanciacion.reduce((sum: number, f: any) => sum + f.valor, 0)
                            ),
                            bold: true,
                            alignment: 'right',
                            fontSize: 9,
                            border: [true, true, true, true]
                        }
                    ]
                ]
            },
            layout: {
                hLineWidth: () => 1,
                vLineWidth: () => 1,
                hLineColor: () => 'black',
                vLineColor: () => 'black'
            },
            margin: [0, 0, 0, 0]
        });
        if (!opciones?.incluirResultados) {
            const contenidoBiblio =
                (referencias && referencias.length > 0)
                    ? { ul: referencias, fontSize: 9  }
                    : { text: 'No se han cargado referencias.', italics: true, fontSize: 9  };

            const contenidoAnexos = {
                stack: [
                    (anexosTexto
                        ? { text: anexosTexto, fontSize: 9  }
                        : { text: 'No se han escrito anexos.', italics: true, fontSize: 9  }),
                    (archivos && archivos.length > 0
                        ? { ul: archivos.map((a: any) => a.nombre), margin: [0, 6, 0, 0], fontSize: 9  }
                        : { text: 'No se han cargado archivos.', italics: true, margin: [0, 6, 0, 0], fontSize: 9  })
                ]
            };

            docDefinition.content.push(
                seccionCaja(4, 'Bibliografía', contenidoBiblio,),
                seccionCaja(5, 'Anexos', contenidoAnexos)
            );
        }
        const nombreCoord = (datos?.coordinadorActual?.nombreCompleto || 'N/D').toString();
        let date = formatDate(Date.now(), 'yyyy-MM-dd', 'es-ES');
        if (!opciones?.incluirResultados) {
            const estudiantes = (integrantes || []).filter((i: any) =>
                (i.tipoVinculacion || '').toLowerCase().includes('estudiante')
            );
            docDefinition.content.push({
                table: {
                    widths: ['*', '*', '*'],
                    body: [
                        [
                            { text: '7. FIRMAS', colSpan: 3, alignment: 'center', bold: true, border: [true, true, true, true], fontSize: 9 },
                            {}, {}
                        ],
                        [
                            { text: 'Coordinador(a) del proyecto:', colSpan: 3, alignment: 'center', border: [true, true, true, true], fontSize: 9 },
                            {}, {}
                        ],
                        [
                            { text: `Nombre: ${nombreCoord}`, border: [true, true, true, true], fontSize: 9 },
                            { text: `Firma:${nombreCoord}`, alignment: 'center', margin: [0, 6, 0, 0], border: [true, true, true, true], fontSize: 9 },
                            { text: `Fecha: ${date}`, border: [true, true, true, true], fontSize: 9 }
                        ],
                        [
                            { text: 'Estudiantes:', colSpan: 3, alignment: 'center', border: [true, true, true, true], fontSize: 9 },
                            {}, {}
                        ],
                        ...estudiantes.map((e: any) => ([
                            { text: `Nombre: ${e.nombreCompleto || 'N/D'}`, border: [true, true, true, true], fontSize: 9 },
                            { text: `Firma:${e.nombreCompleto || 'N/D'}`, alignment: 'center', margin: [0, 6, 0, 0], border: [true, true, true, true], fontSize: 9 },
                            { text: `Fecha: ${date}`, border: [true, true, true, true], fontSize: 9 }
                        ]))
                    ]
                },
                layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    hLineColor: () => 'black',
                    vLineColor: () => 'black',
                    paddingTop: () => 4,
                    paddingBottom: () => 4,
                    paddingLeft: () => 4,
                    paddingRight: () => 4
                },
                margin: [0, 10, 0, 0]
            });
        }


        if (opciones?.incluirResultados && datos?.resultadoProyecto) {
            const r = datos.resultadoProyecto;

            docDefinition.content.push({
                table: {
                    widths: ['*'],
                    body: [[{ text: '3.  RESULTADOS OBTENIDOS', bold: true, alignment: 'center', fontSize: 9 }]]
                },
                layout: {
                    hLineWidth: () => 1, vLineWidth: () => 1,
                    hLineColor: () => '#000', vLineColor: () => '#000'
                },
                margin: [0, 14, 0, 6]
            });

            const nd = 'N/D';
            const fila = (numero: string, etiqueta: string, valor: string | null | undefined) => ([
                { text: `${numero}.  ${etiqueta}:`, bold: true, fontSize: 9, margin: [4, 4, 4, 4] },
                { text: (valor && String(valor).trim()) ? valor : nd, fontSize: 9, margin: [6, 4, 6, 4] }
            ]);

            docDefinition.content.push({
                table: {
                    widths: ['38%', '62%'],
                    body: [
                        fila('3.1', 'Descripción de las acciones llevadas a cabo y los resultados obtenidos', r.descripcionAcciones),
                        fila('3.2', 'Enumeración y descripción de los resultados obtenidos', r.enumeracionResultados),
                        fila('3.3', 'Grado de impacto del proyecto', r.gradoImpacto),
                        fila('3.4', 'Aporte del proyecto (Perspectiva presente y futura)', r.aportePerspectiva),
                        fila('3.5', 'Actores relevantes que contribuyeron al proyecto', r.actoresRelevantes),
                    ]
                },
                layout: {
                    hLineWidth: () => 1, vLineWidth: () => 1,
                    hLineColor: () => '#000', vLineColor: () => '#000',
                    paddingTop: () => 2, paddingBottom: () => 2,
                    paddingLeft: () => 2, paddingRight: () => 2
                }
            });

            docDefinition.content.push({
                table: {
                    widths: ['*'],
                    body: [[{ text: '4.  CONCLUSIONES', bold: true, alignment: 'center', fontSize: 9 }]]
                },
                layout: {
                    hLineWidth: () => 1, vLineWidth: () => 1,
                    hLineColor: () => '#000', vLineColor: () => '#000'
                },
                margin: [0, 14, 0, 6]
            });

            docDefinition.content.push({
                table: {
                    widths: ['*'],
                    body: [[
                        {
                            text: [
                                { text: 'Conclusiones y principales recomendaciones:\n', bold: true },
                                (r.conclusiones && String(r.conclusiones).trim()) ? r.conclusiones : nd
                            ],
                            fontSize: 9, margin: [6, 6, 6, 30]
                        }
                    ]]
                },
                layout: {
                    hLineWidth: () => 1, vLineWidth: () => 1,
                    hLineColor: () => '#000', vLineColor: () => '#000',
                    paddingTop: () => 2, paddingBottom: () => 2,
                    paddingLeft: () => 2, paddingRight: () => 2
                },
                margin: [0, 0, 0, 10]
            });

            docDefinition.content.push({
                table: {
                    widths: ['*', 300, '*'],
                    body: [

                        [
                            { text: '', border: [false, false, false, false] },
                            { text: nombreCoord, alignment: 'center', bold: true, fontSize: 10, margin: [0, 0, 0, 2], border: [false, false, false, false] },
                            { text: '', border: [false, false, false, false] }
                        ],
                        [
                            { text: '', border: [false, false, false, false] },
                            {
                                canvas: [{ type: 'line', x1: 0, y1: 0, x2: 300, y2: 0, lineWidth: 1 }],
                                border: [false, false, false, false],
                                margin: [0, 6, 0, 2]
                            },
                            { text: '', border: [false, false, false, false] }
                        ],
                        [
                            { text: '', border: [false, false, false, false] },
                            { text: 'Coordinador Proyecto', alignment: 'center', fontSize: 9, border: [false, false, false, false] },
                            { text: '', border: [false, false, false, false] }
                        ]
                    ]
                },
                layout: 'noBorders',
                margin: [0, 8, 0, 0]
            });
        }

        pdfMake.createPdf(docDefinition).download(`Proyecto_${proyecto.nombreProyecto}.pdf`);
    }

    private formatearCOP(valor: number): string {
        return valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
    }
}
