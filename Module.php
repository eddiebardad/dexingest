<?php
namespace DexIngest;

use Laminas\Mvc\MvcEvent;
use Omeka\Module\AbstractModule;

class Module extends AbstractModule
{
    public function getAutoloaderConfig()
    {
        return parent::getAutoloaderConfig();
    }

    public function getConfig()
    {
        return include __DIR__ . '/config/module.config.php';
    }

    public function onBootstrap(MvcEvent $event)
    {
        parent::onBootstrap($event);
        $acl = $this->getServiceLocator()->get('Omeka\Acl');
        $acl->allow(
            ['global_admin', 'site_admin'],
            'DexIngest\Controller\Admin\Index',
            [
                'index',
                'upload',
                'status',
                'csrf',
                'scrape',
                'runReady',
                'readyPreview',
                'readyQuarantine',
                'providers-probe',
                'providers-save',
                'providers-delete',
                'providers-download',
                'tombstones',
                'tombstones-clear',
                'legacyRedirect',
            ]
        );
    }
}
