<?php
namespace DexIngest;

use DexIngest\Controller\Admin\IndexController;
use DexIngest\Service\Controller\Admin\IndexControllerFactory;

return [
    'controllers' => [
        'factories' => [
            'DexIngest\Controller\Admin\Index' => IndexControllerFactory::class,
        ],
    ],
    'navigation' => [
        'AdminModule' => [
            [
                'label' => 'DexIngest',
                'route' => 'admin/dex-ingest',
                'resource' => 'DexIngest\Controller\Admin\Index',
                'privilege' => 'index',
            ],
        ],
    ],
    'router' => [
        'routes' => [
            'admin' => [
                'child_routes' => [
                    'cdex-ingest-legacy' => [
                        'type' => \Laminas\Router\Http\Literal::class,
                        'options' => [
                            'route' => '/cdex-ingest',
                            'defaults' => [
                                '__NAMESPACE__' => 'DexIngest\Controller\Admin',
                                'controller' => 'Index',
                                'action' => 'legacyRedirect',
                            ],
                        ],
                        'may_terminate' => true,
                    ],
                    'dex-ingest' => [
                        'type' => \Laminas\Router\Http\Literal::class,
                        'options' => [
                            'route' => '/dex-ingest',
                            'defaults' => [
                                '__NAMESPACE__' => 'DexIngest\Controller\Admin',
                                'controller' => 'Index',
                                'action' => 'index',
                            ],
                        ],
                        'may_terminate' => true,
                        'child_routes' => [
                            'run-ready' => [
                                'type' => \Laminas\Router\Http\Literal::class,
                                'options' => [
                                    'route' => '/run-ready',
                                    'defaults' => [
                                        '__NAMESPACE__' => 'DexIngest\Controller\Admin',
                                        'controller' => 'Index',
                                        'action' => 'runReady',
                                    ],
                                ],
                                'may_terminate' => true,
                            ],
                            'ready-preview' => [
                                'type' => \Laminas\Router\Http\Literal::class,
                                'options' => [
                                    'route' => '/ready-preview',
                                    'defaults' => [
                                        '__NAMESPACE__' => 'DexIngest\Controller\Admin',
                                        'controller' => 'Index',
                                        'action' => 'readyPreview',
                                    ],
                                ],
                                'may_terminate' => true,
                            ],
                            'ready-quarantine' => [
                                'type' => \Laminas\Router\Http\Literal::class,
                                'options' => [
                                    'route' => '/ready-quarantine',
                                    'defaults' => [
                                        '__NAMESPACE__' => 'DexIngest\Controller\Admin',
                                        'controller' => 'Index',
                                        'action' => 'readyQuarantine',
                                    ],
                                ],
                                'may_terminate' => true,
                            ],
                            'default' => [
                                'type' => \Laminas\Router\Http\Segment::class,
                                'options' => [
                                    'route' => '/:action',
                                    'constraints' => [
                                        'action' => 'upload|status|csrf|scrape|providers-probe|providers-save|providers-delete|providers-download|tombstones-clear|tombstones',
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ],
    ],
    'view_manager' => [
        'template_path_stack' => [
            dirname(__DIR__) . '/view',
        ],
    ],
];
